/**
 * The themes the catalogue draws from — eight at first (flows §6.4), nine since
 * the elephant joined the animal block, ten since the rocket opened the space one.
 *
 * Data only: no copy lives here. A theme's names come from the dictionary at
 * `subject.<slug>.name` / `.nameAlt` (flows §9.1, decision 015), and the slug is
 * what ties the two together — which is why the slugs read as full words rather
 * than abbreviations.
 */

/**
 * The five come-to-life motions (PRD 4.7). The eight themes cover all five and
 * the 32 variations add no sixth (theme-variations §2.4 M2, §4), so this list is
 * the whole contract for the animation engine.
 */
export const MOTION_PRESETS = ['walk', 'run', 'swim', 'fly', 'bounce'] as const

export type MotionPreset = (typeof MOTION_PRESETS)[number]

/**
 * 단계 2(따라 그리기·휴면) 자산을 가진 원년 여덟 테마.
 *
 * 아홉 번째 테마부터는 단계 1(스크래치 채움)의 실루엣만 갖고 온다 — 단계 2는 휴면이라
 * `tracingArt`·`colouringArt`를 새로 그릴 이유가 없고, 그리지 않았다는 사실이 여기
 * 타입에 남아 있어야 각성 때 무엇이 비어 있는지가 보인다.
 */
export type StageTwoThemeSlug =
  | 'dinosaur'
  | 'cat'
  | 'dog'
  | 'fish'
  | 'car'
  | 'butterfly'
  | 'apple'
  | 'flower'

export type ThemeSlug = StageTwoThemeSlug | 'elephant' | 'rocket'

export type Theme = {
  slug: ThemeSlug
  motion: MotionPreset
}

/**
 * Board order, left to right and top row first (flows §6.2 · §6.4).
 *
 * 판이 카테고리 판으로 바뀐 뒤로 이 순서는 화면 배치가 아니라 카탈로그의 순서다
 * (§8.5) — 새 테마는 끝에 붙고, 어느 블록에 서는지는 `categories.ts`가 정한다.
 */
export const THEMES: readonly Theme[] = [
  { slug: 'dinosaur', motion: 'run' },
  { slug: 'cat', motion: 'walk' },
  { slug: 'dog', motion: 'walk' },
  { slug: 'fish', motion: 'swim' },
  { slug: 'car', motion: 'run' },
  { slug: 'butterfly', motion: 'fly' },
  { slug: 'apple', motion: 'bounce' },
  { slug: 'flower', motion: 'bounce' },
  { slug: 'elephant', motion: 'walk' },
  /* 열 번째 — 우주 칸을 여는 도안이다 (장면 스크래치 1단계). 코끼리와 같은 자리에
     선다: 단계 1 자산만 갖고 왔고 `StageTwoThemeSlug` 밖에 있다. */
  { slug: 'rocket', motion: 'fly' },
] as const
