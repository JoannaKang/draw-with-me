import { afterEach, describe, expect, it, vi } from 'vitest'

import { SERVICE_WORKER_URL, registerServiceWorker } from '@/lib/offline/registerServiceWorker'

/**
 * 등록은 조용해야 한다 (6라운드 오프라인 트랙 · 무실패 원칙).
 *
 * 서비스 워커가 없는 브라우저, 등록이 거부되는 상황(비 HTTPS·사설 모드), 아직 로드가
 * 끝나지 않은 문서 — 어느 쪽에서도 화면에 아무 일이 일어나지 않는다. 앱은 서비스
 * 워커가 있으면 오프라인에서도 열리고, 없으면 예전처럼 온라인에서만 열릴 뿐이다.
 */

type Registrar = ReturnType<typeof makeNavigator>

function makeNavigator(register: (url: string, options?: unknown) => Promise<unknown>) {
  return { serviceWorker: { register: vi.fn(register) } }
}

/** jsdom 창을 흉내 내되 `readyState`를 테스트가 정한다. */
function makeWindow(options: {
  navigator?: Registrar | Record<string, never>
  readyState?: DocumentReadyState
}) {
  const listeners = new Map<string, Set<EventListener>>()
  return {
    navigator: options.navigator ?? {},
    document: { readyState: options.readyState ?? 'complete' },
    addEventListener: vi.fn((type: string, listener: EventListener) => {
      const set = listeners.get(type) ?? new Set()
      set.add(listener)
      listeners.set(type, set)
    }),
    removeEventListener: vi.fn((type: string, listener: EventListener) => {
      listeners.get(type)?.delete(listener)
    }),
    /** 테스트가 직접 창의 load를 발화시킨다. */
    fire(type: string) {
      for (const listener of listeners.get(type) ?? []) listener(new Event(type))
    },
    count(type: string) {
      return listeners.get(type)?.size ?? 0
    },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('서비스 워커 등록', () => {
  it('asks the browser for /sw.js at the root scope once the document is loaded', () => {
    const navigator = makeNavigator(async () => ({}))
    const win = makeWindow({ navigator, readyState: 'complete' })

    registerServiceWorker(win as unknown as Window)

    expect(navigator.serviceWorker.register).toHaveBeenCalledWith(SERVICE_WORKER_URL, {
      scope: '/',
    })
    expect(SERVICE_WORKER_URL).toBe('/sw.js')
  })

  it('waits for the load event when the document is still parsing', () => {
    const navigator = makeNavigator(async () => ({}))
    const win = makeWindow({ navigator, readyState: 'loading' })

    registerServiceWorker(win as unknown as Window)
    // 첫 페인트와 자산 다운로드가 등록과 경쟁하지 않도록 로드 뒤로 미룬다.
    expect(navigator.serviceWorker.register).not.toHaveBeenCalled()

    win.fire('load')
    expect(navigator.serviceWorker.register).toHaveBeenCalledTimes(1)
  })

  it('does nothing at all in a browser without service workers', () => {
    const win = makeWindow({ navigator: {}, readyState: 'complete' })

    expect(() => registerServiceWorker(win as unknown as Window)).not.toThrow()
    expect(win.addEventListener).not.toHaveBeenCalled()
  })

  it('swallows a rejected registration instead of surfacing an error', async () => {
    const navigator = makeNavigator(async () => {
      throw new Error('SecurityError: insecure origin')
    })
    const win = makeWindow({ navigator, readyState: 'complete' })

    registerServiceWorker(win as unknown as Window)
    // 마이크로태스크가 비워질 때까지 — 삼켜지지 않았다면 여기서 unhandled rejection.
    await Promise.resolve()
    await Promise.resolve()

    expect(navigator.serviceWorker.register).toHaveBeenCalledTimes(1)
  })

  it('hands back a cleanup that drops a pending load listener', () => {
    const navigator = makeNavigator(async () => ({}))
    const win = makeWindow({ navigator, readyState: 'loading' })

    const cleanup = registerServiceWorker(win as unknown as Window)
    expect(win.count('load')).toBe(1)

    cleanup()
    expect(win.count('load')).toBe(0)

    win.fire('load')
    expect(navigator.serviceWorker.register).not.toHaveBeenCalled()
  })

  it('is a no-op when there is no window at all (server render)', () => {
    expect(() => registerServiceWorker(undefined)).not.toThrow()
  })
})
