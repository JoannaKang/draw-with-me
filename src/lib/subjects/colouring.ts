/**
 * 색칠 레이어의 자산 계약 (play-loop §9.2 · 결정 038 / D-51).
 *
 * PRD 4.3's "정교한 경계 인식 불필요" is realised here rather than at runtime: the
 * asset hands over the areas already closed, so nothing has to work out where a
 * two-year-old's wobbly line meant to go. Taking the child's own outline as the
 * boundary is what would make generosity impossible (§6.2 근거 3).
 *
 * 무대 여백은 영역이 아니다 (요구 7). Marks made on the bare paper stay as marks —
 * a region list that covered the whole stage would turn every stray touch into a
 * flood of colour.
 */

import type { ThemeSlug } from './themes'

/**
 * 색칠 영역 하나 — STAGE_VIEWBOX 좌표의 닫힌 path (요구 1·2·8).
 *
 * The slug is the unit everything else counts in: what gets filled, what the
 * lifted corner asks about when it wants to know whether every area has been
 * coloured once (§6.7), and what a saved artwork records a colour against
 * (§8.3 ③).
 */
export type ColouringRegion = {
  readonly slug: string
  /** `M`·`C`로만 그리고 `Z`로 닫는다 — 판정이 이 path를 폴리곤으로 걸어야 한다. */
  readonly d: string
}

export type ColouringArt = {
  readonly theme: ThemeSlug
  /** 3~6개 (계약 8항). 순서는 그리는 순서일 뿐 칠하는 순서가 아니다. */
  readonly regions: readonly ColouringRegion[]
}
