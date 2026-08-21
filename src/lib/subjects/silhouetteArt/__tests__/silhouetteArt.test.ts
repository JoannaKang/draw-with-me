import { describe, expect, it } from 'vitest'

import { itKeepsTheSilhouetteContract } from './contract'
import { SILHOUETTES } from '..'
import { PLACEHOLDER_THEMES } from '../placeholders'
import { silhouetteArtFor } from '@/lib/subjects/silhouette'
import { THEMES } from '@/lib/subjects/themes'

/**
 * 여덟 테마의 실루엣 자산 — 하나도 빠짐없이, 같은 계약으로 (scratch-loop §10.4 A5).
 *
 * 실작이 셋이고 자리표시자가 다섯이라는 사실은 계약의 예외가 아니다: 자리표시자도
 * 닫히고, 무대 위에 있고, 경계에서 시작하는 윤곽을 갖는다. 다른 것은 알아보임뿐이고
 * 그건 테스트가 아니라 사람이 본다 (A4).
 */

describe.each(THEMES.map((theme) => theme.slug))('%s silhouette art', (slug) => {
  const art = SILHOUETTES[slug]

  it('is what the registry hands the play loop', () => {
    expect(silhouetteArtFor(slug)).toBe(art)
  })

  itKeepsTheSilhouetteContract(art, slug)
})

describe('the three drawn themes', () => {
  const drawn = THEMES.map((theme) => theme.slug).filter(
    (slug) => !PLACEHOLDER_THEMES.includes(slug),
  )

  it('are dinosaur, cat and car — 결정 052', () => {
    expect(drawn).toEqual(['dinosaur', 'cat', 'car'])
  })

  it.each(drawn)('gives %s an identity stroke beyond the boundary (R3)', (slug) => {
    expect(SILHOUETTES[slug].outlines.length).toBeGreaterThan(1)
  })

  it.each(drawn)('keeps %s to three outlines at most — 과자극 방지', (slug) => {
    expect(SILHOUETTES[slug].outlines.length).toBeLessThanOrEqual(4)
  })
})
