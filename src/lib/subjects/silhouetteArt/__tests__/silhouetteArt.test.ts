import { describe, expect, it } from 'vitest'

import { itKeepsTheSilhouetteContract } from './contract'
import { subpathsOf } from './geometry'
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

describe.each(THEMES.map((theme) => theme.slug))('%s silhouette art', (slug) => {
  const art = SILHOUETTES[slug]

  it('is what the registry hands the play loop', () => {
    expect(silhouetteArtFor(slug)).toBe(art)
  })

  itKeepsTheSilhouetteContract(art, slug)

  it('gives the theme an identity stroke beyond the boundary (R3)', () => {
    expect(art.outlines.length).toBeGreaterThan(1)
  })

  it('keeps identity strokes to twelve at most (결정 058 ①)', () => {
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
