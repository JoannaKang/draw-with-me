import type { MotionPreset, ThemeSlug } from './themes'

/**
 * The variation catalogue — the original eight pools of four (theme-variations
 * §3), plus an empty pool for every theme that arrives without props.
 *
 * Data only, like `themes.ts`: the names live in the dictionary under
 * `${key}.name` / `.nameAlt` (§5 of that document, decision 015). The stem is
 * written out rather than composed at the call site so the lookup stays a
 * compile-time check instead of a string cast.
 *
 * Every row carries three facts the screens need:
 * - `motion`  the come-to-life preset, chosen per variation rather than
 *             inherited from the theme (§2.4 M1) and never a sixth kind (M2).
 * - `prop`    the one thing added to the colouring layer that tells the card
 *             apart. The tracing layer is identical across a theme's four
 *             cards (drawing contract 7), so the card picture is the prop.
 * - `key`     the i18n stem, always `variation.<theme>.<slug>`.
 */

/**
 * The props the cards draw with. Fewer kinds than variations on purpose — a
 * hat is a hat on a cat, a fish and an apple, and one drawing serves all three.
 */
export const PROP_KINDS = [
  'ball',
  'wave',
  'flames',
  'cake',
  'helmet',
  'hat',
  'pillow',
  'umbrella',
  'bubbles',
  'partyHat',
  'snowflake',
  'crown',
  'stripes',
  'wings',
  'ladder',
  'iceCream',
  'star',
  'flower',
  'smile',
  'caterpillar',
  'leaf',
  'seeds',
  'pot',
  'wateringCan',
  'butterfly',
] as const

export type PropKind = (typeof PROP_KINDS)[number]

type VariationShape = {
  slug: string
  theme: ThemeSlug
  motion: MotionPreset
  prop: PropKind
  key: string
}

export const VARIATIONS = {
  // 3.1 공룡 — 기본 run
  dinosaur: [
    { slug: 'football', theme: 'dinosaur', motion: 'run', prop: 'ball', key: 'variation.dinosaur.football' },
    { slug: 'swim', theme: 'dinosaur', motion: 'swim', prop: 'wave', key: 'variation.dinosaur.swim' },
    { slug: 'fire', theme: 'dinosaur', motion: 'run', prop: 'flames', key: 'variation.dinosaur.fire' },
    { slug: 'cake', theme: 'dinosaur', motion: 'bounce', prop: 'cake', key: 'variation.dinosaur.cake' },
  ],

  // 3.2 고양이 — 기본 walk
  cat: [
    { slug: 'spaceSuit', theme: 'cat', motion: 'fly', prop: 'helmet', key: 'variation.cat.spaceSuit' },
    { slug: 'hat', theme: 'cat', motion: 'walk', prop: 'hat', key: 'variation.cat.hat' },
    { slug: 'nap', theme: 'cat', motion: 'bounce', prop: 'pillow', key: 'variation.cat.nap' },
    { slug: 'umbrella', theme: 'cat', motion: 'walk', prop: 'umbrella', key: 'variation.cat.umbrella' },
  ],

  // 3.3 강아지 — 기본 walk
  dog: [
    { slug: 'ball', theme: 'dog', motion: 'run', prop: 'ball', key: 'variation.dog.ball' },
    { slug: 'bath', theme: 'dog', motion: 'bounce', prop: 'bubbles', key: 'variation.dog.bath' },
    { slug: 'party', theme: 'dog', motion: 'bounce', prop: 'partyHat', key: 'variation.dog.party' },
    { slug: 'snow', theme: 'dog', motion: 'walk', prop: 'snowflake', key: 'variation.dog.snow' },
  ],

  // 3.4 물고기 — 기본 swim
  fish: [
    { slug: 'crown', theme: 'fish', motion: 'swim', prop: 'crown', key: 'variation.fish.crown' },
    { slug: 'hat', theme: 'fish', motion: 'swim', prop: 'hat', key: 'variation.fish.hat' },
    { slug: 'rainbow', theme: 'fish', motion: 'swim', prop: 'stripes', key: 'variation.fish.rainbow' },
    { slug: 'sky', theme: 'fish', motion: 'fly', prop: 'wings', key: 'variation.fish.sky' },
  ],

  // 3.5 자동차 — 기본 run
  car: [
    { slug: 'fireEngine', theme: 'car', motion: 'run', prop: 'ladder', key: 'variation.car.fireEngine' },
    { slug: 'iceCream', theme: 'car', motion: 'run', prop: 'iceCream', key: 'variation.car.iceCream' },
    { slug: 'stars', theme: 'car', motion: 'run', prop: 'star', key: 'variation.car.stars' },
    { slug: 'sky', theme: 'car', motion: 'fly', prop: 'wings', key: 'variation.car.sky' },
  ],

  // 3.6 나비 — 기본 fly (네 변주 모두 fly, theme-variations §3.6 주석)
  butterfly: [
    { slug: 'rainbow', theme: 'butterfly', motion: 'fly', prop: 'stripes', key: 'variation.butterfly.rainbow' },
    { slug: 'flower', theme: 'butterfly', motion: 'fly', prop: 'flower', key: 'variation.butterfly.flower' },
    { slug: 'sparkle', theme: 'butterfly', motion: 'fly', prop: 'star', key: 'variation.butterfly.sparkle' },
    { slug: 'crown', theme: 'butterfly', motion: 'fly', prop: 'crown', key: 'variation.butterfly.crown' },
  ],

  // 3.7 사과 — 기본 bounce
  apple: [
    { slug: 'smile', theme: 'apple', motion: 'bounce', prop: 'smile', key: 'variation.apple.smile' },
    { slug: 'hat', theme: 'apple', motion: 'bounce', prop: 'hat', key: 'variation.apple.hat' },
    { slug: 'friend', theme: 'apple', motion: 'bounce', prop: 'caterpillar', key: 'variation.apple.friend' },
    { slug: 'branch', theme: 'apple', motion: 'bounce', prop: 'leaf', key: 'variation.apple.branch' },
  ],

  // 3.8 꽃 — 기본 bounce
  flower: [
    { slug: 'sunflower', theme: 'flower', motion: 'bounce', prop: 'seeds', key: 'variation.flower.sunflower' },
    { slug: 'pot', theme: 'flower', motion: 'bounce', prop: 'pot', key: 'variation.flower.pot' },
    { slug: 'watering', theme: 'flower', motion: 'bounce', prop: 'wateringCan', key: 'variation.flower.watering' },
    { slug: 'butterfly', theme: 'flower', motion: 'bounce', prop: 'butterfly', key: 'variation.flower.butterfly' },
  ],

  /*
   * 3.9 코끼리 — 소품 변주 없이 시작한다.
   *
   * 원년 여덟의 넷씩은 카드 판(S1b)이 테마마다 넉 장을 필요로 하던 때의 수다. 지금
   * 판에 서는 것은 카테고리 블록이고(§8.4), 소품 변주는 자기 실루엣이 없어 어차피
   * 목록에 오르지 않는다(§7.3 자산 게이트) — 이름만 넷 더 만드는 대신 빈 풀로 둔다.
   */
  elephant: [],

  /* 3.10 로켓 — 코끼리와 같은 이유로 빈 풀이다. */
  rocket: [],
} as const satisfies Record<ThemeSlug, readonly VariationShape[]>

export type Variation = (typeof VARIATIONS)[ThemeSlug][number]

/** Three of the pool's four are on the board at once — plus plain, that is 4. */
export const VISIBLE_VARIATIONS = 3

/**
 * The three cards this session shows for a theme, in board order (§6.8).
 *
 * Deterministic by design: the same rotation always yields the same three in
 * the same order, so "아까 그 축구 공룡" can be found again, and four sessions
 * are enough to have seen the whole pool.
 */
export function visibleVariations(
  theme: ThemeSlug,
  rotation: number,
): readonly Variation[] {
  const pool: readonly Variation[] = VARIATIONS[theme]
  const count = Math.min(VISIBLE_VARIATIONS, pool.length)
  const start = ((Math.trunc(rotation) % pool.length) + pool.length) % pool.length

  return Array.from({ length: count }, (_, i) => pool[(start + i) % pool.length])
}
