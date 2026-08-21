/*
 * 그려봐 서비스 워커 — 비행기에서도 앱이 열리게 하는 것, 그 하나가 목적이다.
 *
 * 놀이 루프는 이미 네트워크를 부르지 않는다: 도안·색칠 칸·실루엣이 전부 번들 안의 TS
 * 모듈이고(결정 010·023·052), 작품 레코드는 메모리에, 세션 시계는 벽시계에 있다. 그래서
 * 무선이 없는 곳에서 깨지는 것은 놀이가 아니라 "앱을 여는 일" 하나뿐이고, 여기서 하는
 * 일도 딱 그만큼이다 — 한 번 받아 둔 앱을 다시 내주는 것.
 *
 * 두 가지 규칙뿐이다.
 *
 *   1. 페이지(내비게이션)는 네트워크 먼저, 실패하면 캐시. 새로 배포한 버전이 캐시에
 *      갇혀 영영 안 보이는 사고가 구조적으로 생기지 않는다.
 *   2. `/_next/static/**`는 캐시 먼저. 파일명에 내용 해시가 박혀 있어서, 그 URL의 내용은
 *      절대 바뀌지 않는다 — 한 번 받으면 영원히 유효하다. 셀프 호스팅된 next/font의
 *      woff2도 같은 자리(`/_next/static/media/*`)에 있으므로 같은 규칙을 탄다.
 *
 * 캐시 이름에 빌드 id를 심지 않는 이유: 그러려면 sw.js를 빌드 시점에 생성해야 하는데,
 * 위 두 규칙이면 이미 오래된 페이지가 고착될 수 없다(1번). 게다가 캐시에 남은 옛 해시
 * 자산은 쓰레기가 아니라 보험이다 — 오프라인 상태로 남아 있는 옛 HTML이 참조하는 것이
 * 바로 그 파일들이다. 그래서 무효화는 손으로 올리는 VERSION 하나로 충분하다.
 * (사용자에게 보이는 문자열은 이 파일에 없다. "오프라인입니다" 배너 없음 — 무실패 원칙:
 * 그냥 열리거나, 캐시가 아예 없던 첫 방문이면 브라우저 기본 화면일 뿐이다.)
 *
 * 이 파일은 번들을 거치지 않는 플레인 JS다. 검증은 `src/lib/offline/__tests__`의
 * 시험대(판단 흐름)와 프로덕션 빌드 위의 Playwright 관통 테스트(실제 오프라인)가 한다.
 */

/** 캐시를 통째로 버리고 싶을 때만 올린다. 배포마다 올릴 필요는 없다 (위 주석 참고). */
const VERSION = 'v1'
const PREFIX = 'draw-with-me-'
const PAGE_CACHE = PREFIX + 'pages-' + VERSION
const STATIC_CACHE = PREFIX + 'static-' + VERSION
const CURRENT = [PAGE_CACHE, STATIC_CACHE]

/** 아이가 여는 유일한 경로. 오프라인 첫 진입의 최후 보루다. */
const ENTRY = '/'

/** HTML이 이름을 부르는 해시 자산들. 따옴표·역슬래시 앞에서 끊긴다. */
const STATIC_REF = /\/_next\/static\/[A-Za-z0-9._@%/-]+/g

/**
 * 앱 껍데기와 그것이 부르는 해시 자산을 함께 담는다.
 *
 * 워커는 등록된 뒤에야 페이지를 맡기 때문에, 첫 방문에서 이미 지나간 청크·폰트 요청은
 * 워커의 눈에 띄지 않는다. 그것을 그냥 두면 "한 번 열어 봤으니 비행기에서도 열린다"는
 * 약속이 브라우저 HTTP 캐시의 수명에 얹히게 된다. 그래서 설치 때 HTML을 한 번 읽어
 * `/_next/static/**` 참조를 직접 담는다 — 어차피 방금 받은 파일들이라 대개 HTTP
 * 캐시에서 해결되고, 실패하는 것이 있어도 조용히 건너뛴다.
 */
async function precache() {
  const pages = await caches.open(PAGE_CACHE)
  await pages.add(ENTRY)

  const shell = await pages.match(ENTRY)
  if (!shell) return

  const html = await shell.text()
  const refs = html.match(STATIC_REF)
  if (!refs) return

  const statics = await caches.open(STATIC_CACHE)
  const seen = []
  await Promise.all(
    refs.map((ref) => {
      if (seen.indexOf(ref) !== -1) return undefined
      seen.push(ref)
      return statics.add(ref).catch(() => undefined)
    }),
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precache()
      // 첫 방문이 이미 지하철이었다면 담을 것이 없다. 그래도 설치는 끝난다.
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.indexOf(PREFIX) === 0 && CURRENT.indexOf(name) === -1)
            .map((name) => caches.delete(name)),
        ),
      )
      .catch(() => undefined)
      // 이미 열려 있는 탭도 곧바로 이 워커가 맡는다.
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request

  // GET이 아닌 것, 다른 오리진, 워커 자신, 검수용 `/dev/**`는 손대지 않는다.
  // (워커 스크립트를 캐시하면 새 배포가 자기 자신을 갈아 끼울 수 없게 된다.)
  if (request.method !== 'GET') return

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js') return
  if (url.pathname === '/dev' || url.pathname.indexOf('/dev/') === 0) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(event, PAGE_CACHE, ENTRY))
    return
  }

  if (url.pathname.indexOf('/_next/static/') === 0) {
    event.respondWith(cacheFirst(event, STATIC_CACHE))
    return
  }

  // 아이콘·매니페스트처럼 해시 없는 같은 오리진 파일: 온라인이면 늘 새것,
  // 오프라인이면 지난번 것. 캐시 먼저였다면 옛 아이콘이 못 박힐 자리다.
  event.respondWith(networkFirst(event, STATIC_CACHE, null))
})

/** 응답을 캐시에 담아도 되는가. 리다이렉트된 응답은 내비게이션에 다시 못 쓴다. */
function storable(response) {
  return Boolean(response) && response.ok === true && response.redirected !== true
}

function remember(event, cacheName, response) {
  if (!storable(response)) return
  const copy = response.clone()
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.put(event.request, copy))
      .catch(() => undefined),
  )
}

async function networkFirst(event, cacheName, fallbackPath) {
  try {
    const response = await fetch(event.request)
    remember(event, cacheName, response)
    return response
  } catch (error) {
    const cached = await caches.match(event.request)
    if (cached) return cached

    if (fallbackPath) {
      // 홈 화면 앱이 `start_url`에 쿼리를 붙여 열었을 때처럼, 정확히 같은 URL이
      // 캐시에 없어도 앱 껍데기 하나면 아이는 놀 수 있다.
      const entry = await caches.match(fallbackPath)
      if (entry) return entry
    }

    // 캐시조차 없는 첫 방문 — 서비스 워커가 없던 때와 똑같이 브라우저에 맡긴다.
    throw error
  }
}

async function cacheFirst(event, cacheName) {
  const cached = await caches.match(event.request)
  if (cached) return cached

  const response = await fetch(event.request)
  remember(event, cacheName, response)
  return response
}
