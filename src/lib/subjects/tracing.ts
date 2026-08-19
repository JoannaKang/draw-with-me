/**
 * The shared coordinate system of the artwork stage (play-loop §2.2 · §9.1,
 * decision 038 / D-43).
 *
 * One stage, one viewBox, for every screen of the play loop and for all eight
 * themes. A wide dinosaur and a tall flower are padded inside this box rather
 * than given boxes of their own — a stage that changes shape between subjects
 * is a different sheet of paper each time, and the whole point of D-43 is that
 * it is the same sheet from S2 through S5 (play-loop §14 question 5).
 *
 * How the numbers were fixed, on the target device (iPad gen 7 landscape,
 * 1080 × 810 CSS px, 264 ppi at 2×, so 5.197 CSS px per millimetre):
 *
 *   810 px viewport height
 *   −  66 guardian strip (TimerBar)
 *   −  20 neutral band
 *   − 200 tool strip, held at S4's height on every screen
 *   = 524 px of stage height → 524 × 1.4 = 734 px wide
 *
 * 524 / 810 = 65% of the screen's short side, clear of D-43's 55% floor, and
 * the 7:5 shape is the sheet-of-paper ratio (A-series is 1.414) rounded to a
 * number that divides by hand. The CSS side of this budget lives in
 * `globals.css`; only the drawing coordinates live here.
 */

import type { ThemeSlug } from './themes'

/** 무대·자산 공용 좌표계. 7:5 — 위 주석의 계산에서 확정. */
export const STAGE_VIEWBOX: { readonly width: number; readonly height: number } =
  { width: 1400, height: 1000 }

/**
 * 가이드 굵기 W — viewBox 단위. 모든 테마 공통.
 *
 * A tenth of the stage's short side. On the stage above that is
 * 100 × (734 / 1400) = 52.4 CSS px = 10.1 mm, the middle of PRD 4.1's
 * 8–12 mm band, so the child's own stroke can cover it exactly (play-loop §4).
 * Being a ratio rather than a pixel value, it holds on any screen the stage is
 * laid out on — the millimetres only need re-checking if the ratio moves.
 */
export const GUIDE_WIDTH = 100

export type TracingStroke = {
  /** 획 중심선의 SVG path data. 경로의 시작→끝이 곧 획의 방향이다 (play-loop §9.1 요구 2·3). */
  d: string
}

export type TracingArt = {
  theme: ThemeSlug
  /** strokes 인덱스 — 시작점 화살표가 붙는 앵커 획 (play-loop §9.1 요구 4). */
  anchor: number
  /** 3~5개. 배열 순서는 완성 연출의 이어 그리기 순서일 뿐, 아이에게 요구하는 순서가 아니다 (요구 6). */
  strokes: readonly TracingStroke[]
}
