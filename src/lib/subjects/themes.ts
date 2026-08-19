/**
 * The eight themes of the S1a board (flows §6.4).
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

export type ThemeSlug =
  | 'dinosaur'
  | 'cat'
  | 'dog'
  | 'fish'
  | 'car'
  | 'butterfly'
  | 'apple'
  | 'flower'

export type Theme = {
  slug: ThemeSlug
  motion: MotionPreset
}

/** Board order, left to right and top row first (flows §6.2 · §6.4). */
export const THEMES: readonly Theme[] = [
  { slug: 'dinosaur', motion: 'run' },
  { slug: 'cat', motion: 'walk' },
  { slug: 'dog', motion: 'walk' },
  { slug: 'fish', motion: 'swim' },
  { slug: 'car', motion: 'run' },
  { slug: 'butterfly', motion: 'fly' },
  { slug: 'apple', motion: 'bounce' },
  { slug: 'flower', motion: 'bounce' },
] as const
