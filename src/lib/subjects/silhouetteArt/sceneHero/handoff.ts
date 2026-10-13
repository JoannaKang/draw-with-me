import type { SilhouetteArt } from '../../silhouette'

/**
 * 장면 주인공 선화의 데이터 파일 — ui 핸드오프 JSON의 모양 그대로 (결정 076).
 *
 * **이 폴더의 `*.json`은 ui가 낸 데이터 파일을 손대지 않고 넣은 것이다.** 좌표·획은 제작
 * 스크립트가 그은 것이고(부위 불리언 · 합집합 실루엣 · E5 간격 보정), 여기서 다시 그리지
 * 않는다. 데이터가 고쳐지면 **JSON 파일 하나를 바꿔 넣는 것으로 끝나도록** 자산 파일
 * (`../dinosaur.ts` 등)은 이 함수로 읽기만 한다.
 *
 * 읽는 필드는 셋뿐이다: `silhouette`(판정 실루엣 — 부위 합집합, D4), `outlines`([0]은
 * 판정 실루엣과 같은 궤적, 그 뒤로 부위 경계와 표면 표식), `fillsProposal`(눈·콧구멍의
 * 채운 경로). 나머지(`outlineRoles` · `bbox` · `dotsFallback` 등)는 제작 기록이라 앱이 쓰지
 * 않는다 — 특히 `dotsFallback`은 `fills` 승인 전의 원형 대체안이라 읽지 않는다.
 */
export type HeroArtData = {
  readonly silhouette: string
  readonly outlines: readonly string[]
  readonly fillsProposal: readonly { readonly d: string }[]
}

export function heroArtOf(theme: SilhouetteArt['theme'], data: HeroArtData): SilhouetteArt {
  return {
    theme,
    silhouette: data.silhouette,
    outlines: data.outlines,
    fills: data.fillsProposal.map((fill) => fill.d),
  }
}
