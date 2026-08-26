import { THEMES, type MotionPreset, type ThemeSlug } from './themes'
import { VARIATIONS, type Variation } from './variations'

/**
 * 카테고리 카탈로그 — 여섯 묶음과 그 안의 도안 (scratch-loop §8.5 · §8.6 · 결정 059~061).
 *
 * **말의 뜻 셋** (§7.3의 표 그대로):
 *
 *   카테고리  S1a 판에 서는 묶음. 오너 확정 6종 — 공룡·동물·탈것·자연·바다·우주
 *   도안      한 장의 종이가 무엇인가. 실루엣·윤곽·프리셋·이름을 가진 **하나의 그림**
 *   대표 도안 카테고리를 대표하는 한 장. S1a 카드의 그림이자 블록의 첫 장이다 (R8)
 *
 * 도안은 **(테마, 변주키) 쌍**이다 — 기존 8테마·32변주가 하나도 사라지지 않은 채 여섯
 * 묶음 아래로 들어가고(§8.5 매핑 표), 공룡 종 셋이 같은 1차원 목록에 나란히 산다
 * (§8.6 — 별도의 3단을 만들지 않는다). 종을 `variationKey`에 태우는 이유는 그래야
 * 작품 레코드·이름표·S1 카드가 이미 쓰던 한 쌍으로 종이를 계속 가리킬 수 있기 때문이다.
 *
 * **카테고리는 도안에서 파생되는 값이다** (C3) — 작품 레코드에 따로 담지 않는다. 카탈로그가
 * 바뀌어도 지난 작품이 깨지지 않는다.
 *
 * 여기 있는 것은 데이터뿐이고 회전도 자산 게이트도 모른다 — 그 둘은 `playlist.ts`가
 * 이 카탈로그 위에서 한다 (§7.3).
 */

/** 그냥 카드 — 변주 없이 테마 자신 (session-setup §6.7 P4). */
export const PLAIN_CARD = 'plain'

/** 판 순서 그대로 (§8.5 표). 우주는 도안이 생기는 날 여섯 번째 칸으로 선다. */
export const CATEGORY_SLUGS = [
  'dinosaur',
  'animal',
  'vehicle',
  'nature',
  'sea',
  'space',
] as const

export type CategorySlug = (typeof CATEGORY_SLUGS)[number]

/**
 * 이름표·카드가 읽는 사전 줄기 (결정 015 / D-11 — `.name` / `.nameAlt` 쌍이 붙는다).
 *
 * 공룡 넷만 `subject.*` 밖에 있다: 대표는 결정 060으로 「브라키오사우루스」가 되었고
 * (그림과 이름이 일치한다 — 긴 목이 곧 브라키오의 R1 근거), 종 셋은 자기 이름을 가진
 * 자기 그림이다. 나머지 테마의 plain 도안은 여전히 테마 이름 그대로다.
 */
export type NameStem =
  | Variation['key']
  | `subject.${ThemeSlug}`
  | 'variation.dinosaur.brachiosaurus'
  | 'variation.dinosaur.stegosaurus'
  | 'variation.dinosaur.pteranodon'
  | 'variation.dinosaur.triceratops'

/** 한 장의 종이가 무엇인가 (§7.3 "도안"). */
export type Design = {
  readonly theme: ThemeSlug
  /** S1의 카드 id와 같은 값 — `'plain'`, 종 slug, 또는 소품 변주 slug. */
  readonly variationKey: string
  /** 이름 쌍이 붙는 줄기. 이름 없는 도안은 만들지 않는다. */
  readonly key: NameStem
  /** 이 그림이 살아나는 방식 (§8.6 표 · `MOTION_PRESETS`). */
  readonly motion: MotionPreset
}

export type Category = {
  readonly slug: CategorySlug
  /**
   * 대표 도안 — S1a 카드의 그림이자 블록의 첫 장 (R8).
   *
   * **아트가 아직 없는 카테고리는 없다** (우주, §8.5). 회색 칸도 "준비 중"도 두지
   * 않으므로 이 자리가 비어 있다는 사실 자체가 판과 목록에서 그 칸을 지운다.
   */
  readonly lead: Design | null
  /**
   * 대표 뒤에 서는 도안들 — **다른 종이 먼저, 같은 종의 소품 변주가 나중** (C5).
   *
   * 블록의 앞쪽에서 서로 다른 종을 보는 편이 "이 묶음이 무엇인가"를 알려 준다. 소품
   * 변주는 같은 종의 반복이라 뒤가 맞다.
   */
  readonly pool: readonly Design[]
}

/** 테마 → 카테고리 (§8.5 매핑 표 · C1 몸통이 정한다 · 사과는 자연 — 결정 060). */
const THEME_CATEGORY: Record<ThemeSlug, CategorySlug> = {
  dinosaur: 'dinosaur',
  cat: 'animal',
  dog: 'animal',
  car: 'vehicle',
  flower: 'nature',
  butterfly: 'nature',
  apple: 'nature',
  fish: 'sea',
  elephant: 'animal',
  rocket: 'space',
}

/**
 * 이 도안은 어느 묶음의 것인가 (C1 · C3).
 *
 * `Record`라 새 테마는 아이 앞의 미아가 되기 전에 여기서 타입 오류가 된다.
 */
export function categoryOfTheme(theme: ThemeSlug): CategorySlug {
  return THEME_CATEGORY[theme]
}

const motionOfTheme = (theme: ThemeSlug): MotionPreset =>
  THEMES.find((one) => one.slug === theme)!.motion

/** 테마 자신의 도안 — 대표 공룡만 이름이 따로다 (결정 060). */
function plain(theme: ThemeSlug): Design {
  return {
    theme,
    variationKey: PLAIN_CARD,
    key: theme === 'dinosaur' ? 'variation.dinosaur.brachiosaurus' : `subject.${theme}`,
    motion: motionOfTheme(theme),
  }
}

/** 소품 변주 넷 — 이름도 프리셋도 카탈로그가 이미 갖고 있다 (결정 025 / D-30). */
function props(theme: ThemeSlug): readonly Design[] {
  return VARIATIONS[theme].map((variation) => ({
    theme,
    variationKey: variation.slug,
    key: variation.key,
    motion: variation.motion,
  }))
}

/** 공룡 종 셋 — 실루엣은 `DINOSAUR_SPECIES`, 프리셋은 §8.6 표 (결정 061). */
const DINOSAUR_SPECIES_DESIGNS: readonly Design[] = [
  {
    theme: 'dinosaur',
    variationKey: 'stegosaurus',
    key: 'variation.dinosaur.stegosaurus',
    motion: 'walk',
  },
  {
    theme: 'dinosaur',
    variationKey: 'pteranodon',
    key: 'variation.dinosaur.pteranodon',
    motion: 'fly',
  },
  {
    theme: 'dinosaur',
    variationKey: 'triceratops',
    key: 'variation.dinosaur.triceratops',
    motion: 'walk',
  },
]

export const CATEGORIES: readonly Category[] = [
  {
    slug: 'dinosaur',
    lead: plain('dinosaur'),
    pool: [...DINOSAUR_SPECIES_DESIGNS, ...props('dinosaur')],
  },
  {
    slug: 'animal',
    lead: plain('cat'),
    /* 고양이 · 강아지 · 코끼리 — 다른 종이 먼저다 (C5). */
    pool: [plain('dog'), plain('elephant'), ...props('cat'), ...props('dog')],
  },
  {
    slug: 'vehicle',
    lead: plain('car'),
    pool: props('car'),
  },
  {
    slug: 'nature',
    lead: plain('flower'),
    pool: [
      plain('butterfly'),
      plain('apple'),
      ...props('flower'),
      ...props('butterfly'),
      ...props('apple'),
    ],
  },
  {
    slug: 'sea',
    lead: plain('fish'),
    pool: props('fish'),
  },
  /*
   * 우주 — 오너 확정 6종의 여섯 번째. **로켓이 오면서 칸이 열렸다** (장면 스크래치
   * 1단계). 우주비행사·행성·달은 아직 아트 대기라 풀은 비어 있고, 블록은 대표 한 장
   * 길이로 선다 — 짧은 블록은 다음 블록으로 이어붙으므로 아이 쪽에 구멍이 없다 (R6').
   */
  {
    slug: 'space',
    lead: plain('rocket'),
    pool: [],
  },
] as const satisfies readonly Category[]

/** 이 묶음의 도안 전부 — 대표부터, 그다음 풀 순서 그대로 (C5). */
export function designsOf(category: Category): readonly Design[] {
  return category.lead === null ? category.pool : [category.lead, ...category.pool]
}

/**
 * (테마, 변주키)로 도안 하나 — 없으면 없다고 답한다.
 *
 * `variationKey`는 두 모습으로 온다: S1이 넘기는 카드 id(slug 또는 `'plain'`)와 사전
 * 줄기 그 자체. 둘 다 받는 이유는 이 값이 화면과 레코드 사이를 오가는 동안 어느 쪽
 * 모습이든 될 수 있기 때문이고, 어느 쪽이든 가리키는 종이는 하나다.
 */
export function findDesign(
  theme: ThemeSlug,
  variationKey?: string | null,
): Design | null {
  const wanted =
    variationKey === null || variationKey === undefined ? PLAIN_CARD : variationKey
  const category = CATEGORIES.find((one) => one.slug === categoryOfTheme(theme))
  if (category === undefined) return null

  return (
    designsOf(category).find(
      (design) =>
        design.theme === theme &&
        (design.variationKey === wanted || design.key === wanted),
    ) ?? null
  )
}
