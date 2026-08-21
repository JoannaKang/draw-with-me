/**
 * 크레용 여덟 자루 (play-loop §6.3 · 결정 038 / D-52).
 *
 * 무지개 여섯에 분홍과 갈색. Black and white are left out on purpose: white on
 * cream paper is a touch that does nothing (= a broken screen to a two-year-old,
 * §2.1) and black is on the tone-and-manner's banned list and would bury the
 * child's own drawing. Brown and pink are in because dinosaurs, dogs, trees and
 * flowers need them, and because both are words a two-year-old already has
 * (PRD 4.6 — 색 이름은 핵심 어휘).
 *
 * 결정 033의 UI 8색과는 독립이다. These are content colours — the material the
 * child works with, not the furniture of the app — so they get a token group of
 * their own (`--color-crayon-*`), and even where a value overlaps with a UI
 * token it is reached through the content token (결정 038).
 *
 * 배열 순서가 곧 팔레트 순서이고, 첫 자리가 처음부터 집혀 있다 (D-54): a child who
 * does not know that crayons must be picked up still paints, in red, from the
 * first touch (§6.6 1행).
 */

export const CRAYON_COLOURS = [
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'brown',
] as const

export type CrayonColour = (typeof CRAYON_COLOURS)[number]

/** 처음부터 집혀 있는 자루 — 언제나 첫 자리다 (§6.6 · 결정 024 / D-27의 예측 가능성). */
export const DEFAULT_CRAYON: CrayonColour = CRAYON_COLOURS[0]

/**
 * 색 패드 여섯 — 무지개 (scratch-loop §5.4 · 결정 052).
 *
 * 빨주노초파보. 위의 여덟 자루에서 분홍과 갈색을 뺀 부분집합이고, 뺀 이유는 색이
 * 모자라서가 아니라 **패드가 커야 하기 때문**이다: 지름 18vmin짜리 원 여섯이 한 줄에
 * 들어가는 것이 상한이고(§5.3 산술 점검), 못 누르는 색은 어휘가 되지 않는다.
 *
 * 여섯이 **무지개 순서**인 것은 오너 확정이다(결정 052). 이 시기 색 학습의 표준
 * 서사가 무지개고(노래·그림책), 그래서 여섯이 흩어진 색 여섯이 아니라 하나의 익숙한
 * 집합으로 읽힌다.
 *
 * 여덟 자루(`CRAYON_COLOURS`)는 지우지 않는다 — 단계 2(따라 그리기)가 휴면 중이고
 * 그 화면이 아직 쓰고 있다. 두 배열이 갈라진 것이 아니라, 단계 1이 그 부분집합을
 * 쓰는 것이다.
 */
export const PAD_COLOURS = [
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
] as const satisfies readonly CrayonColour[]

export type PadColour = (typeof PAD_COLOURS)[number]

/** 처음부터 집혀 있는 패드 — 첫 자리, 빨강 (§5.3 기본 선택 · D-54 계승). */
export const DEFAULT_PAD: PadColour = PAD_COLOURS[0]

/**
 * 크레용 색을 쓰는 유일한 경로 — 값은 `globals.css`의 토큰에만 있다 (CLAUDE.md 규칙 1).
 *
 * The stick, the name in hand, the colour a region is filled with and a scribble
 * on the bare paper all come through here, so re-tuning a crayon is one line of
 * CSS and never a hunt through components.
 */
export const crayonVar = (colour: CrayonColour): string => `var(--color-crayon-${colour})`

/** i18n 색 이름 키의 줄기 — `colour.<slug>.name` / `.nameAlt` (play-loop §10.3). */
export const crayonNameKey = (colour: CrayonColour) => `colour.${colour}.name` as const
export const crayonNameAltKey = (colour: CrayonColour) => `colour.${colour}.nameAlt` as const
