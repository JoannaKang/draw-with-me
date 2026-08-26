import { describe, expect, it } from 'vitest'

import {
  CATEGORIES,
  CATEGORY_SLUGS,
  PLAIN_CARD,
  categoryOfTheme,
  designsOf,
  findDesign,
  type CategorySlug,
} from '../categories'
import { ko } from '@/lib/i18n/dictionaries/ko'
import { THEMES, type ThemeSlug } from '../themes'
import { VARIATIONS } from '../variations'

/**
 * 카테고리 카탈로그 (scratch-loop §8.5 · §8.6 · 결정 059~061).
 *
 * 여섯 묶음과 그 안의 도안. **카테고리는 도안에서 파생되는 값이고**(C3) 도안은
 * (테마, 변주키) 쌍이다 — 기존 8테마·32변주가 하나도 사라지지 않은 채 여섯 묶음
 * 아래로 들어간다(§8.5 매핑 표).
 */

const key = (theme: ThemeSlug, variationKey: string) => `${theme}/${variationKey}`

describe('CATEGORIES — 여섯 묶음 (§8.5)', () => {
  it('오너 확정 6종이 표 순서대로 선다', () => {
    expect(CATEGORY_SLUGS).toEqual([
      'dinosaur',
      'animal',
      'vehicle',
      'nature',
      'sea',
      'space',
    ])
    expect(CATEGORIES.map((one) => one.slug)).toEqual(CATEGORY_SLUGS)
  })

  it('대표 도안은 §8.5 표 그대로 — 로켓이 우주 칸을 열었다', () => {
    const lead = (slug: CategorySlug) => CATEGORIES.find((one) => one.slug === slug)!.lead

    expect(lead('dinosaur')).toMatchObject({ theme: 'dinosaur', variationKey: PLAIN_CARD })
    expect(lead('animal')).toMatchObject({ theme: 'cat', variationKey: PLAIN_CARD })
    expect(lead('vehicle')).toMatchObject({ theme: 'car', variationKey: PLAIN_CARD })
    expect(lead('nature')).toMatchObject({ theme: 'flower', variationKey: PLAIN_CARD })
    expect(lead('sea')).toMatchObject({ theme: 'fish', variationKey: PLAIN_CARD })
    expect(lead('space')).toMatchObject({ theme: 'rocket', variationKey: PLAIN_CARD })
  })

  it('모든 테마가 §8.5 매핑 그대로 소속된다 — 사과는 자연이다 (결정 060)', () => {
    const expected: Record<ThemeSlug, CategorySlug> = {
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

    for (const theme of THEMES) {
      expect(categoryOfTheme(theme.slug)).toBe(expected[theme.slug])
    }
  })

  it('한 도안은 한 카테고리에만 산다 (C2)', () => {
    const seen = new Set<string>()

    for (const category of CATEGORIES) {
      for (const design of designsOf(category)) {
        const id = key(design.theme, design.variationKey)
        expect(seen.has(id)).toBe(false)
        /* 소속 표와 카탈로그가 같은 말을 한다 — 두 자리가 갈라지지 않는다. */
        expect(categoryOfTheme(design.theme)).toBe(category.slug)
        seen.add(id)
      }
    }

    /* 10 plain + 32 소품 변주 + 공룡 종 3 = 45. 삭제 0 (§8.5). */
    expect(seen.size).toBe(45)
  })

  it('공룡 블록의 풀 순서는 다른 종 먼저, 소품 변주 나중이다 (C5 · §8.6)', () => {
    const dinosaur = CATEGORIES.find((one) => one.slug === 'dinosaur')!

    expect(dinosaur.pool.map((one) => one.variationKey)).toEqual([
      'stegosaurus',
      'pteranodon',
      'triceratops',
      'football',
      'swim',
      'fire',
      'cake',
    ])
  })

  it('동물·자연도 다른 종이 먼저다 (C5)', () => {
    const pool = (slug: CategorySlug) =>
      CATEGORIES.find((one) => one.slug === slug)!.pool.map((one) =>
        key(one.theme, one.variationKey),
      )

    expect(pool('animal').slice(0, 2)).toEqual(['dog/plain', 'elephant/plain'])
    expect(pool('nature').slice(0, 2)).toEqual(['butterfly/plain', 'apple/plain'])
  })

  /**
   * 우주 블록은 대표 한 장뿐이다 — 우주비행사·행성·달은 아직 아트 대기다.
   *
   * 이 검사가 재는 것은 "짧은 블록이 허용된다"이지 "우주가 비어 있다"가 아니다:
   * 대표가 생긴 순간 칸이 서고, 풀이 비어 있어도 블록은 한 장 길이로 돈다 (R6').
   */
  it('우주 블록은 대표 한 장으로 선다 (§8.5)', () => {
    const space = CATEGORIES.find((one) => one.slug === 'space')!

    expect(designsOf(space).map((one) => one.theme)).toEqual(['rocket'])
  })
})

describe('도안 — 이름과 몸짓을 자기가 든다 (§8.6 · 결정 015)', () => {
  it('모든 도안의 이름 쌍이 사전에 실제로 있다', () => {
    for (const category of CATEGORIES) {
      for (const design of designsOf(category)) {
        expect(ko[`${design.key}.name`]).toBeTruthy()
        expect(ko[`${design.key}.nameAlt`]).toBeTruthy()
      }
    }
  })

  it('대표 공룡의 이름은 「브라키오사우루스」다 (결정 060 개칭)', () => {
    const design = findDesign('dinosaur', PLAIN_CARD)!

    expect(design.key).toBe('variation.dinosaur.brachiosaurus')
    expect(ko[`${design.key}.name`]).toBe('브라키오사우루스')
    expect(design.motion).toBe('run')
  })

  it('공룡 종 셋은 §8.6 표의 프리셋을 든다', () => {
    expect(findDesign('dinosaur', 'stegosaurus')!.motion).toBe('walk')
    expect(findDesign('dinosaur', 'pteranodon')!.motion).toBe('fly')
    expect(findDesign('dinosaur', 'triceratops')!.motion).toBe('walk')
  })

  it('소품 변주는 자기 프리셋과 이름을 그대로 물려받는다 (결정 025 / D-30)', () => {
    for (const variation of VARIATIONS.dinosaur) {
      const design = findDesign('dinosaur', variation.slug)!
      expect(design.key).toBe(variation.key)
      expect(design.motion).toBe(variation.motion)
    }
  })

  it('plain 도안은 테마 몸짓을 든다', () => {
    expect(findDesign('cat', PLAIN_CARD)!.motion).toBe('walk')
    expect(findDesign('fish', PLAIN_CARD)!.motion).toBe('swim')
  })

  it('모르는 도안에는 없다고 답한다 — 던지지 않는다', () => {
    expect(findDesign('cat', '그런 도안은 없다')).toBeNull()
  })

  it('사전 줄기로도 찾아진다 — 레코드와 화면이 같은 도안을 가리킨다', () => {
    expect(findDesign('cat', 'variation.cat.hat')!.variationKey).toBe('hat')
  })
})
