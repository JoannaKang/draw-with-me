import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createContext, runInContext } from 'node:vm'

/**
 * `public/sw.js`를 진짜 워커 전역처럼 생긴 상자 안에서 실행시키는 시험대.
 *
 * 서비스 워커는 번들을 거치지 않는 플레인 JS이고 브라우저 전역(`caches`·`clients`·
 * `skipWaiting`)에만 기댄다. 그래서 import로 불러올 수 없다 — 대신 파일을 읽어 그
 * 전역들을 흉내 낸 vm 컨텍스트에서 돌리고, 이벤트를 손으로 발화시킨다.
 *
 * 여기서 검증하는 것은 "어떤 요청이 어느 캐시로 가는가"라는 판단 흐름이다. 진짜
 * 캐시 API·진짜 오프라인은 프로덕션 빌드 위의 Playwright 관통 테스트가 본다.
 */

export const ORIGIN = 'https://draw.test'

export class FakeResponse {
  readonly body: string
  readonly status: number
  readonly ok: boolean
  readonly redirected: boolean

  constructor(
    body: string,
    init: { status?: number; ok?: boolean; redirected?: boolean } = {},
  ) {
    this.body = body
    this.status = init.status ?? 200
    this.ok = init.ok ?? (this.status >= 200 && this.status < 300)
    this.redirected = init.redirected ?? false
  }

  async text(): Promise<string> {
    return this.body
  }

  clone(): FakeResponse {
    return new FakeResponse(this.body, {
      status: this.status,
      ok: this.ok,
      redirected: this.redirected,
    })
  }
}

export interface FakeRequest {
  url: string
  method: string
  mode: string
}

export function request(
  path: string,
  init: { method?: string; mode?: string } = {},
): FakeRequest {
  return {
    url: new URL(path, ORIGIN).href,
    method: init.method ?? 'GET',
    mode: init.mode ?? 'no-cors',
  }
}

/** 페이지를 여는 요청 — 브라우저는 이것만 `navigate` 모드로 보낸다. */
export function navigation(path: string): FakeRequest {
  return request(path, { mode: 'navigate' })
}

function keyOf(target: FakeRequest | string): string {
  return typeof target === 'string' ? new URL(target, ORIGIN).href : target.url
}

/** 켰다 껐다 할 수 있는 네트워크. 꺼진 동안 fetch는 브라우저처럼 즉시 거절한다. */
export class Network {
  online = true
  readonly calls: string[] = []
  readonly canned = new Map<string, FakeResponse>()

  serve(path: string, response: FakeResponse): void {
    this.canned.set(new URL(path, ORIGIN).href, response)
  }

  readonly fetch = async (target: FakeRequest | string): Promise<FakeResponse> => {
    const url = keyOf(target)
    this.calls.push(url)
    if (!this.online) throw new TypeError('Failed to fetch')
    return (this.canned.get(url) ?? new FakeResponse(`network:${url}`)).clone()
  }

  callsFor(path: string): number {
    const url = new URL(path, ORIGIN).href
    return this.calls.filter((call) => call === url).length
  }
}

class FakeCache {
  readonly entries = new Map<string, FakeResponse>()

  constructor(private readonly network: Network) {}

  async put(target: FakeRequest | string, response: FakeResponse): Promise<void> {
    this.entries.set(keyOf(target), response)
  }

  async match(target: FakeRequest | string): Promise<FakeResponse | undefined> {
    return this.entries.get(keyOf(target))
  }

  async add(target: FakeRequest | string): Promise<void> {
    const response = await this.network.fetch(target)
    if (!response.ok) throw new TypeError(`cache.add failed for ${keyOf(target)}`)
    this.entries.set(keyOf(target), response)
  }

  async addAll(targets: Array<FakeRequest | string>): Promise<void> {
    for (const target of targets) await this.add(target)
  }
}

class FakeCacheStorage {
  readonly opened = new Map<string, FakeCache>()

  constructor(private readonly network: Network) {}

  async open(name: string): Promise<FakeCache> {
    const existing = this.opened.get(name)
    if (existing) return existing
    const created = new FakeCache(this.network)
    this.opened.set(name, created)
    return created
  }

  async keys(): Promise<string[]> {
    return [...this.opened.keys()]
  }

  async delete(name: string): Promise<boolean> {
    return this.opened.delete(name)
  }

  async match(target: FakeRequest | string): Promise<FakeResponse | undefined> {
    for (const cache of this.opened.values()) {
      const hit = await cache.match(target)
      if (hit) return hit
    }
    return undefined
  }

  /** 테스트 편의: 특정 캐시에 무엇이 들었는지 URL 목록으로. */
  contents(name: string): string[] {
    return [...(this.opened.get(name)?.entries.keys() ?? [])]
  }

  /** 어느 캐시든 상관없이 이 URL이 담겼는가. */
  holds(path: string): boolean {
    const url = new URL(path, ORIGIN).href
    return [...this.opened.values()].some((cache) => cache.entries.has(url))
  }
}

export interface FetchOutcome {
  /** 워커가 `respondWith`로 응답을 가로챘는가. 아니면 브라우저 기본 동작. */
  handled: boolean
  response?: FakeResponse
  error?: unknown
}

export interface Harness {
  network: Network
  caches: FakeCacheStorage
  claimed: () => number
  skippedWaiting: () => number
  install: () => Promise<void>
  activate: () => Promise<void>
  fetch: (target: FakeRequest) => Promise<FetchOutcome>
}

export function loadServiceWorker(network: Network = new Network()): Harness {
  const source = readFileSync(join(process.cwd(), 'public', 'sw.js'), 'utf8')
  const listeners = new Map<string, Array<(event: unknown) => void>>()
  const cacheStorage = new FakeCacheStorage(network)
  let claims = 0
  let skips = 0

  const scope: Record<string, unknown> = {
    console,
    URL,
    caches: cacheStorage,
    fetch: network.fetch,
    location: { origin: ORIGIN, href: `${ORIGIN}/sw.js` },
    clients: {
      claim: async () => {
        claims += 1
      },
    },
    skipWaiting: async () => {
      skips += 1
    },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      const bucket = listeners.get(type) ?? []
      bucket.push(listener)
      listeners.set(type, bucket)
    },
  }
  scope.self = scope
  createContext(scope)
  runInContext(source, scope, { filename: 'public/sw.js' })

  async function lifecycle(type: 'install' | 'activate'): Promise<void> {
    const waits: Array<Promise<unknown>> = []
    const event = {
      type,
      waitUntil: (value: unknown) => {
        waits.push(Promise.resolve(value))
      },
    }
    for (const listener of listeners.get(type) ?? []) listener(event)
    await Promise.all(waits)
  }

  async function dispatchFetch(target: FakeRequest): Promise<FetchOutcome> {
    let responded: unknown
    let handled = false
    const waits: Array<Promise<unknown>> = []
    const event = {
      request: target,
      respondWith: (value: unknown) => {
        handled = true
        responded = value
      },
      waitUntil: (value: unknown) => {
        waits.push(Promise.resolve(value).catch(() => undefined))
      },
    }

    for (const listener of listeners.get('fetch') ?? []) listener(event)

    const outcome: FetchOutcome = { handled }
    if (handled) {
      try {
        outcome.response = (await responded) as FakeResponse
      } catch (error) {
        outcome.error = error
      }
    }
    await Promise.all(waits)
    return outcome
  }

  return {
    network,
    caches: cacheStorage,
    claimed: () => claims,
    skippedWaiting: () => skips,
    install: () => lifecycle('install'),
    activate: () => lifecycle('activate'),
    fetch: dispatchFetch,
  }
}
