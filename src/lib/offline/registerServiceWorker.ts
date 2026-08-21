/**
 * 서비스 워커 등록 — 조용히 되거나, 조용히 안 되거나.
 *
 * 무실패 원칙(PRD 핵심)은 코드 계층에도 적용된다: 워커가 없는 브라우저, 등록이 거부되는
 * 상황(비 HTTPS 오리진, 일부 사설 모드), 설치 중 오류 — 어느 쪽에서도 화면에는 아무 일도
 * 일어나지 않는다. 워커가 붙으면 다음 실행부터 오프라인에서도 열리고, 안 붙으면 예전처럼
 * 온라인에서만 열릴 뿐이다. 아이도 보호자도 그 차이를 알림으로 통보받지 않는다.
 */

/** 워커 스크립트는 `public/sw.js` — 오리진 루트에 그대로 서빙된다. */
export const SERVICE_WORKER_URL = '/sw.js'

/** 루트 스코프여야 `/`와 `/_next/**`를 함께 맡을 수 있다. */
const OPTIONS: RegistrationOptions = { scope: '/' }

const noop = () => {}

type MaybeWindow = Pick<
  Window,
  'navigator' | 'document' | 'addEventListener' | 'removeEventListener'
>

/**
 * 문서 로드가 끝난 뒤 워커를 등록한다.
 *
 * 로드 뒤로 미루는 이유는 경쟁 때문이다 — 설치 시점의 프리캐시가 첫 화면에 필요한
 * 자산 다운로드와 대역폭을 다투게 두지 않는다.
 *
 * @returns 아직 발화하지 않은 load 리스너를 떼는 정리 함수 (useEffect용).
 */
export function registerServiceWorker(win: MaybeWindow | undefined): () => void {
  if (!win) return noop

  const container = (win.navigator as Navigator | undefined)?.serviceWorker
  if (!container) return noop

  const start = () => {
    // 등록 실패는 여기서 끝난다. 위로 새지 않는다.
    void container.register(SERVICE_WORKER_URL, OPTIONS).catch(() => undefined)
  }

  if (win.document.readyState === 'complete') {
    start()
    return noop
  }

  win.addEventListener('load', start, { once: true })
  return () => win.removeEventListener('load', start)
}
