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
