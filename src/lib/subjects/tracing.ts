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
 *   = 524 px of stage height → 524 × 1.9 = 996 px wide
 *
 * 524 / 810 = 65% of the screen's short side, clear of D-43's 55% floor.
 *
 * **19:10, 종이를 가로로 넓힌 판 (4라운드 — 오너 실기기 관찰).** 처음의 7:5는 세로 예산에서
 * 나온 높이에 종이 비율을 곱한 값이었고, 그래서 좌우에 173px씩 남았다. 실기기에서는 사파리
 * 크롬이 세로를 100px 넘게 가져가 무대가 더 줄고 여백은 250px씩으로 늘어난다 — 아이가 그릴
 * 자리보다 빈 자리가 넓은 화면이다. 세로 예산은 그대로 두고 그 여백을 종이가 먹는다:
 *
 *   | 시나리오                    | 무대 높이 | 7:5 종이   | 19:10 종이  | 화면 폭 점유 |
 *   | 1080 × 810 (크롬 없음)      |   524    | 734 × 524 | 996 × 524  | 68% → 92%   |
 *   | 1080 × 700 (사파리 크롬)    |   414    | 580 × 414 | 787 × 414  | 54% → 73%   |
 *   | 1194 × 834 (11" · 참고)     |   548    | 767 × 548 | 1041 × 548 | 64% → 87%   |
 *
 * 상한은 1032 / 524 = 1.969다 — 그보다 넓으면 1080px 화면에서 **폭**이 먼저 걸려 무대가
 * 높이를 잃고, 잃는 것은 곧 도안의 크기다. 1.9는 그 바로 아래이면서 좌우에 21px씩 숨을
 * 남긴다: 화면 끝에 닿은 종이는 종이로 보이지 않는다.
 *
 * **도안은 커지지 않는다.** 자산은 1400 × 1000 그대로이고 x만 +250 평행이동해 새 상자의
 * 가운데에 선다 (형상·크기·획 간 거리 불변 — 평행이동은 등거리 변환이다). 픽셀/단위 배율은
 * 언제나 높이가 정하므로(524 / 1000) 가이드 굵기도 그대로다. 넓어진 것은 **종이와 자유 낙서
 * 공간**이고, 그만큼 손날이 종이 밖 여백을 짚어 화면을 미는 일도 줄어든다.
 *
 * The CSS side of this budget lives in `globals.css`; only the drawing
 * coordinates live here.
 */

import type { ThemeSlug } from './themes'

/** 무대·자산 공용 좌표계. 19:10 — 위 주석의 계산에서 확정. */
export const STAGE_VIEWBOX: { readonly width: number; readonly height: number } =
  { width: 1900, height: 1000 }

/**
 * 가이드 굵기 W — viewBox 단위. 모든 테마 공통.
 *
 * A tenth of the stage's short side. On the stage above that is
 * 100 × (996 / 1900) = 52.4 CSS px = 10.1 mm, the middle of PRD 4.1's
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
