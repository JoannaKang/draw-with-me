import { describe, expect, it } from 'vitest'

import { MOTION_PRESETS, THEMES } from '../themes'
import { VARIATIONS, VISIBLE_VARIATIONS, visibleVariations } from '../variations'
import { ko } from '@/lib/i18n/dictionaries/ko'

const THEME_SLUGS = THEMES.map((theme) => theme.slug)

describe('VARIATIONS — the catalogue', () => {
  it('gives every theme a pool of four (theme-variations §3, decision 025)', () => {
    for (const slug of THEME_SLUGS) {
      expect(VARIATIONS[slug]).toHaveLength(4)
    }
  })

  it('holds the dinosaur pool exactly as the catalogue writes it', () => {
    expect(VARIATIONS.dinosaur.map((v) => [v.slug, v.motion])).toEqual([
      ['football', 'run'],
      ['swim', 'swim'],
      ['fire', 'run'],
      ['cake', 'bounce'],
    ])
  })

  it('lets a variation carry its own motion, not the theme default (§2.4 M1)', () => {
    // "수영하는 공룡"은 swim, "우주복 입은 고양이"는 fly.
    expect(VARIATIONS.dinosaur[1]).toMatchObject({ slug: 'swim', motion: 'swim' })
    expect(VARIATIONS.cat[0]).toMatchObject({ slug: 'spaceSuit', motion: 'fly' })
    expect(VARIATIONS.fish[3]).toMatchObject({ slug: 'sky', motion: 'fly' })
  })

  it('stays inside the five presets, and invents no sixth (§2.4 M2)', () => {
    const used = new Set(
      THEME_SLUGS.flatMap((slug) => VARIATIONS[slug].map((v) => v.motion)),
    )

    expect([...used].sort()).toEqual([...MOTION_PRESETS].sort())
  })

  it('names the theme it belongs to on every row', () => {
    for (const slug of THEME_SLUGS) {
      for (const variation of VARIATIONS[slug]) {
        expect(variation.theme).toBe(slug)
      }
    }
  })

  it('keeps plain out of the pool — it is the theme itself (§6.7)', () => {
    for (const slug of THEME_SLUGS) {
      expect(VARIATIONS[slug].map((v) => v.slug)).not.toContain('plain')
    }
  })

  it('derives its i18n stem from theme and slug, and both names exist', () => {
    for (const slug of THEME_SLUGS) {
      for (const variation of VARIATIONS[slug]) {
        expect(variation.key).toBe(`variation.${variation.theme}.${variation.slug}`)
        expect(ko[`${variation.key}.name`]).toBeTruthy()
        expect(ko[`${variation.key}.nameAlt`]).toBeTruthy()
      }
    }
  })

  /*
   * 테마마다 하나씩이던 질문(`subject.<theme>.question`)은 여기서 사라졌다 —
   * 도안 판의 머리는 전 카테고리 공통 한 줄 「뭐 그릴까?」다 (결정 060 ·
   * scratch-loop §12.6 개정). 그 한 줄이 실제로 걸리는지는 판이 아는 일이라
   * `SubjectBoards` 쪽에서 본다.
   */
})

describe('visibleVariations — the rotation (§6.8)', () => {
  const slugsAt = (rotation: number) =>
    visibleVariations('dinosaur', rotation).map((v) => v.slug)

  it('shows three of the four', () => {
    expect(VISIBLE_VARIATIONS).toBe(3)
    expect(slugsAt(0)).toHaveLength(3)
  })

  it('starts at the top of the pool on the first session', () => {
    expect(slugsAt(0)).toEqual(['football', 'swim', 'fire'])
  })

  it('turns the pool by one on each session', () => {
    expect(slugsAt(1)).toEqual(['swim', 'fire', 'cake'])
    expect(slugsAt(2)).toEqual(['fire', 'cake', 'football'])
    expect(slugsAt(3)).toEqual(['cake', 'football', 'swim'])
  })

  it('comes back round on the fifth session, having shown the whole pool', () => {
    expect(slugsAt(4)).toEqual(slugsAt(0))

    const seen = new Set([0, 1, 2, 3].flatMap(slugsAt))
    expect(seen.size).toBe(4)
  })

  it('answers the same thing every time it is asked — never at random', () => {
    expect(slugsAt(2)).toEqual(slugsAt(2))
    expect(visibleVariations('cat', 7)).toEqual(visibleVariations('cat', 7))
  })
})
