import { describe, expect, it } from 'vitest'

import { itKeepsTheSilhouetteContract } from './contract'
import { subpathsOf } from './geometry'
import { isOldRuleTheme } from './sceneHeroes'
import { SILHOUETTES } from '..'
import { silhouetteArtFor } from '@/lib/subjects/silhouette'
import { THEMES } from '@/lib/subjects/themes'

/**
 * 여덟 테마의 실루엣 자산 — 하나도 빠짐없이, 같은 계약으로 (scratch-loop §10.4 A5).
 *
 * **이제 여덟이 전부 실작이다.** 자리표시자 다섯이 마지막으로 교체되면서(결정 063의
 * 아트 라운드) “실작 셋 · 임시 다섯”을 갈라 보던 검사가 할 일을 잃었고, 그 자리를 여덟
 * 공통의 정체성 획 규칙이 대신한다. 치수(R5·R6)는 테마별 계약 테스트가 따로 잰다.
 */

/** 정체성 획은 열둘을 넘기지 않는다 (결정 058 ① · 상한 완화 라운드). */
const MAX_IDENTITY_STROKES = 12

/**
 * **그을 것이 하나도 없는 테마** (결정 069).
 *
 * R3이 요구하는 정체성 부위는 소재마다 있다 — 생물은 눈, 자동차는 바퀴. 사과에는 그런
 * 부위가 없다: 실제 사과에 그어진 선이 없고, 자연물 라운드에서 얼굴이 내려오면서 그을
 * 것도 함께 사라졌다(오너 판정 — "자연물에는 눈코입이 필요 없다"). 경계 하나가 곧
 * 그림이다. 다른 일곱은 여전히 획을 진다.
 */
const DRAWS_ONLY_ITS_BOUNDARY = new Set(['apple'])

describe.each(THEMES.map((theme) => theme.slug))('%s silhouette art', (slug) => {
  const art = SILHOUETTES[slug]

  it('is what the registry hands the play loop', () => {
    expect(silhouetteArtFor(slug)).toBe(art)
  })

  itKeepsTheSilhouetteContract(art, slug)

  it('gives the theme an identity stroke beyond the boundary (R3)', () => {
    expect(art.outlines.length).toBeGreaterThan(DRAWS_ONLY_ITS_BOUNDARY.has(slug) ? 0 : 1)
  })

  /**
   * 옛 상한은 **옛 그림체의 자산에만** 건다 (결정 076). 076으로 다시 그린 장면 주인공은
   * 표면 표식 15~45획(E2)이 기본이고, 그 상한은 획 수가 아니라 E3·E4가 정한다 —
   * `sceneHeroArt.test.ts`가 그 자산들의 계약이다.
   */
  it.runIf(isOldRuleTheme(slug))('keeps identity strokes to twelve at most (결정 058 ①)', () => {
    const strokes = art.outlines.slice(1).flatMap((outline) => subpathsOf(outline))
    expect(strokes.length).toBeLessThanOrEqual(MAX_IDENTITY_STROKES)
  })
})

describe('the eight themes', () => {
  it('draw eight different shapes — 두 테마가 같은 종이를 쓰지 않는다', () => {
    const shapes = THEMES.map((theme) => SILHOUETTES[theme.slug].silhouette)
    expect(new Set(shapes).size).toBe(shapes.length)
  })
})
