import { describe, expect, it } from 'vitest'

import {
  FakeResponse,
  Network,
  loadServiceWorker,
  navigation,
  request,
} from './serviceWorkerHarness'

/**
 * 오프라인에서도 앱이 열린다 (6라운드 병행 트랙 · 오너 요구 "비행기에서도 놀 수 있어야").
 *
 * 놀이 루프 자체는 이미 네트워크를 부르지 않는다 — 도안·색칠·실루엣이 전부 번들 안의
 * TS 모듈이고(결정 010·023·052) 작품은 메모리에 있다. 그래서 비행기에서 깨지는 것은
 * 놀이가 아니라 "앱을 여는 일" 하나뿐이고, 이 파일이 지키는 것도 그 하나다.
 *
 * 규칙 둘:
 *   - 페이지(내비게이션)는 네트워크 먼저. 배포한 새 버전이 캐시에 갇히지 않는다.
 *   - `/_next/static/**`는 캐시 먼저. 파일명에 해시가 박혀 있으니 영원히 유효하다.
 */

const PREFIX = 'draw-with-me-'

async function installed(network = new Network()) {
  const worker = loadServiceWorker(network)
  await worker.install()
  await worker.activate()
  return worker
}

describe('설치와 활성화', () => {
  it('precaches the entry page so a cold offline start has something to open', async () => {
    const worker = await installed()

    expect(worker.caches.holds('/')).toBe(true)
    expect(worker.network.callsFor('/')).toBe(1)
  })

  it('takes over immediately instead of waiting for every tab to close', async () => {
    const worker = await installed()

    expect(worker.skippedWaiting()).toBe(1)
    expect(worker.claimed()).toBe(1)
  })

  it('installs even when the precache fetch fails', async () => {
    const network = new Network()
    network.online = false
    const worker = loadServiceWorker(network)

    // 첫 방문이 지하철이었다 해도 설치는 조용히 끝난다 (무실패 원칙).
    await expect(worker.install()).resolves.toBeUndefined()
    expect(worker.skippedWaiting()).toBe(1)
  })

  it('warms the hashed assets that entry page names, so one online visit is enough', async () => {
    const network = new Network()
    network.serve(
      '/',
      new FakeResponse(
        '<html><head>' +
          '<link rel="preload" href="/_next/static/media/jua-9a1b2c.woff2" as="font"/>' +
          '<link rel="stylesheet" href="/_next/static/css/app-1a2b3c.css"/>' +
          '</head><body><script src="/_next/static/chunks/app-8f3a2c.js"></script>' +
          // 인라인 스크립트 안의 이스케이프된 경로("\\"…\\")까지 딸려 오면 안 된다.
          '<script>self.__next={p:"/_next/static/chunks/other-1.js\\"}</script>' +
          '</body></html>',
      ),
    )
    const worker = loadServiceWorker(network)

    await worker.install()

    expect(worker.caches.holds('/_next/static/media/jua-9a1b2c.woff2')).toBe(true)
    expect(worker.caches.holds('/_next/static/css/app-1a2b3c.css')).toBe(true)
    expect(worker.caches.holds('/_next/static/chunks/app-8f3a2c.js')).toBe(true)
    expect(worker.caches.holds('/_next/static/chunks/other-1.js')).toBe(true)
    expect(worker.caches.holds('/_next/static/chunks/other-1.js\\')).toBe(false)
  })

  it('serves a warmed asset from the cache without ever touching the network again', async () => {
    const network = new Network()
    network.serve(
      '/',
      new FakeResponse('<script src="/_next/static/chunks/app-8f3a2c.js"></script>'),
    )
    network.serve('/_next/static/chunks/app-8f3a2c.js', new FakeResponse('chunk body'))
    const worker = await installed(network)

    // 첫 방문 직후 바로 비행기 — 워커가 페이지를 맡기 전에 지나간 요청들이라도
    // 설치 때 미리 담아 두었으므로 두 번째 열기가 성립한다.
    network.online = false
    const offline = await worker.fetch(request('/_next/static/chunks/app-8f3a2c.js'))

    expect(offline.response?.body).toBe('chunk body')
  })

  it('still finishes installing when one of those assets cannot be fetched', async () => {
    const network = new Network()
    network.serve(
      '/',
      new FakeResponse('<script src="/_next/static/chunks/gone-1a2b3c.js"></script>'),
    )
    network.serve('/_next/static/chunks/gone-1a2b3c.js', new FakeResponse('nope', { status: 404 }))
    const worker = loadServiceWorker(network)

    await expect(worker.install()).resolves.toBeUndefined()
    expect(worker.caches.holds('/')).toBe(true)
  })

  it('sweeps its own stale caches on activate and leaves other apps alone', async () => {
    const worker = loadServiceWorker()
    await worker.caches.open(`${PREFIX}pages-v0`)
    await worker.caches.open(`${PREFIX}static-v0`)
    await worker.caches.open('some-other-app')

    await worker.install()
    await worker.activate()

    const names = await worker.caches.keys()
    expect(names).toContain('some-other-app')
    expect(names.filter((name) => name.endsWith('-v0'))).toEqual([])
    // 남은 것은 이번 버전의 캐시들뿐.
    expect(names.filter((name) => name.startsWith(PREFIX)).length).toBeGreaterThan(0)
  })
})

describe('페이지 내비게이션 — 네트워크 먼저', () => {
  it('serves the live page online and keeps a copy for later', async () => {
    const network = new Network()
    network.serve('/', new FakeResponse('fresh deploy'))
    const worker = await installed(network)

    const online = await worker.fetch(navigation('/'))

    expect(online.response?.body).toBe('fresh deploy')
    expect(worker.caches.holds('/')).toBe(true)
  })

  it('falls back to the cached page when the network is gone', async () => {
    const network = new Network()
    network.serve('/', new FakeResponse('the app shell'))
    const worker = await installed(network)
    await worker.fetch(navigation('/'))

    network.online = false
    const offline = await worker.fetch(navigation('/'))

    expect(offline.error).toBeUndefined()
    expect(offline.response?.body).toBe('the app shell')
  })

  it('falls back to the entry page for a URL it never cached', async () => {
    const network = new Network()
    network.serve('/', new FakeResponse('the app shell'))
    const worker = await installed(network)

    network.online = false
    // 홈 화면 앱은 `start_url`에 쿼리를 붙여 열기도 한다.
    const offline = await worker.fetch(navigation('/?source=homescreen'))

    expect(offline.response?.body).toBe('the app shell')
  })

  it('never caches a redirect as the page', async () => {
    const network = new Network()
    network.serve('/', new FakeResponse('redirected body', { redirected: true }))
    const worker = loadServiceWorker(network)
    await worker.activate()

    await worker.fetch(navigation('/'))

    // 리다이렉트된 응답을 내비게이션에 다시 내놓으면 브라우저가 거부한다.
    expect(worker.caches.holds('/')).toBe(false)
  })

  it('leaves the developer routes to the network entirely', async () => {
    const worker = await installed()

    const outcome = await worker.fetch(navigation('/dev/stage'))

    expect(outcome.handled).toBe(false)
    expect(worker.caches.holds('/dev/stage')).toBe(false)
  })
})

describe('정적 자산 — 캐시 먼저', () => {
  const CHUNK = '/_next/static/chunks/app-8f3a2c.js'
  const FONT = '/_next/static/media/jua-9a1b2c.woff2'

  it('goes to the network once and never again for a hashed asset', async () => {
    const network = new Network()
    network.serve(CHUNK, new FakeResponse('chunk body'))
    const worker = await installed(network)

    const first = await worker.fetch(request(CHUNK))
    const second = await worker.fetch(request(CHUNK))

    expect(first.response?.body).toBe('chunk body')
    expect(second.response?.body).toBe('chunk body')
    expect(network.callsFor(CHUNK)).toBe(1)
  })

  it('serves the self-hosted font offline', async () => {
    const network = new Network()
    network.serve(FONT, new FakeResponse('woff2 bytes'))
    const worker = await installed(network)
    await worker.fetch(request(FONT))

    network.online = false
    const offline = await worker.fetch(request(FONT))

    expect(offline.response?.body).toBe('woff2 bytes')
  })

  it('does not store a failed asset response', async () => {
    const network = new Network()
    network.serve(CHUNK, new FakeResponse('not found', { status: 404 }))
    const worker = await installed(network)

    await worker.fetch(request(CHUNK))

    expect(worker.caches.holds(CHUNK)).toBe(false)
  })
})

describe('그 밖의 같은 오리진 파일', () => {
  it('keeps the home-screen icon reachable offline without pinning a stale one', async () => {
    const network = new Network()
    network.serve('/icon-512.png', new FakeResponse('icon v1'))
    const worker = await installed(network)
    await worker.fetch(request('/icon-512.png'))

    // 온라인에서는 늘 새것 — 해시가 없는 파일이라 캐시에 못 박으면 안 된다.
    network.serve('/icon-512.png', new FakeResponse('icon v2'))
    const online = await worker.fetch(request('/icon-512.png'))
    expect(online.response?.body).toBe('icon v2')

    network.online = false
    const offline = await worker.fetch(request('/icon-512.png'))
    expect(offline.response?.body).toBe('icon v2')
  })
})

describe('건드리지 않는 요청', () => {
  it('ignores anything that is not a GET', async () => {
    const worker = await installed()

    const outcome = await worker.fetch(request('/', { method: 'POST' }))

    expect(outcome.handled).toBe(false)
  })

  it('ignores other origins', async () => {
    const worker = await installed()

    const outcome = await worker.fetch({
      url: 'https://fonts.gstatic.com/s/jua/x.woff2',
      method: 'GET',
      mode: 'cors',
    })

    expect(outcome.handled).toBe(false)
  })

  it('ignores its own script so a new deploy can always replace it', async () => {
    const worker = await installed()

    const outcome = await worker.fetch(request('/sw.js'))

    expect(outcome.handled).toBe(false)
  })
})
