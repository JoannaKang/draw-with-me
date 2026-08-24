import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { DesignArt } from '../DesignArt'
import {
  IDENTITY_WIDTH,
  OUTLINE_WIDTH,
  silhouetteArtOf,
} from '@/lib/subjects/silhouette'

/**
 * 도안 카드의 그림 (scratch-loop §8.4).
 *
 * **새로 그린 그림이 아니라 종이 위에서 드러날 바로 그 자산이다** — 카드가 곧 약속이
 * 되려면(R8) 카드의 그림과 도착하는 종이의 그림이 같아야 한다. 그래서 이 화면의
 * 시험은 “예쁘게 나오는가”가 아니라 **자산의 모든 부분이 빠짐없이 왔는가**다:
 * 경계와 정체성 획이 각자 굵기로 갈라져 있고, 채운 점이 함께 온다 (결정 067).
 */

describe('DesignArt — 카드에 서는 것은 종이에 올 그 자산이다 (§8.4)', () => {
  it('draws the boundary and the identity strokes at their own widths (결정 058)', () => {
    const art = silhouetteArtOf('elephant', 'plain')
    render(<DesignArt theme="elephant" variationKey="plain" />)

    const paths = screen
      .getByTestId('design-art-elephant-plain')
      .querySelectorAll('path[stroke-width]')

    expect(paths).toHaveLength(art.outlines.length)
    expect(Number(paths[0].getAttribute('stroke-width'))).toBe(OUTLINE_WIDTH)
    for (const path of Array.from(paths).slice(1)) {
      expect(Number(path.getAttribute('stroke-width'))).toBe(IDENTITY_WIDTH)
    }
  })

  /**
   * 점이 빠지면 카드의 얼굴만 눈이 없다 — 아이가 고른 그림과 오는 그림이 갈라진다.
   */
  it('brings the filled dots along (결정 067)', () => {
    const art = silhouetteArtOf('cat', 'plain')
    render(<DesignArt theme="cat" variationKey="plain" />)

    const dots = screen.getByTestId('design-art-cat-plain').querySelectorAll('circle')

    expect(art.dots).toBeDefined()
    expect(dots).toHaveLength((art.dots ?? []).length)
    expect(dots[0].getAttribute('cx')).toBe(String((art.dots ?? [])[0].cx))
    expect(dots[0].getAttribute('r')).toBe(String((art.dots ?? [])[0].r))
  })

  it('draws no dots for an art that has none — 옛 도안의 카드는 그대로다', () => {
    render(<DesignArt theme="dog" variationKey="plain" />)

    expect(
      screen.getByTestId('design-art-dog-plain').querySelectorAll('circle'),
    ).toHaveLength(0)
  })
})
