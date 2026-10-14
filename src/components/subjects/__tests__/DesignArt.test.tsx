import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { DesignArt } from '../DesignArt'
import {
  IDENTITY_WIDTH,
  OUTLINE_WIDTH,
  silhouetteArtOf,
} from '@/lib/subjects/silhouette'
import { THEMES } from '@/lib/subjects/themes'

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
    /* 생략 힌트(minorOutlines)가 없는 옛 도안으로 잰다 — 획이 하나도 빠지지 않는다. */
    const art = silhouetteArtOf('car', 'plain')
    render(<DesignArt theme="car" variationKey="plain" />)

    const paths = screen
      .getByTestId('design-art-car-plain')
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
    /* 점은 이제 옛 도안의 문법이다 — 자동차 바퀴 축 (076 주인공의 눈은 fills). */
    const art = silhouetteArtOf('car', 'plain')
    render(<DesignArt theme="car" variationKey="plain" />)

    const dots = screen.getByTestId('design-art-car-plain').querySelectorAll('circle')

    expect(art.dots).toBeDefined()
    expect(dots).toHaveLength((art.dots ?? []).length)
    expect(dots[0].getAttribute('cx')).toBe(String((art.dots ?? [])[0].cx))
    expect(dots[0].getAttribute('r')).toBe(String((art.dots ?? [])[0].r))
  })

  /**
   * **카드가 그리는 점의 수는 자산이 적은 수와 같다 — 없으면 하나도 그리지 않는다.**
   *
   * 옛 도안 하나를 "점 없는 자산"의 예로 박아 두었더니 그 도안이 카와이로 전환되는
   * 라운드마다 검사가 무너졌다(결정 067의 일괄 전환). 테마를 고르지 않고 전부에
   * 같은 질문을 하면, 어느 도안이 점을 얻든 이 검사는 그대로 산다.
   */
  it('draws exactly the dots the asset carries (결정 067)', () => {
    for (const { slug } of THEMES) {
      const art = silhouetteArtOf(slug, 'plain')
      const view = render(<DesignArt theme={slug} variationKey="plain" />)

      expect(
        screen.getByTestId(`design-art-${slug}-plain`).querySelectorAll('circle'),
      ).toHaveLength((art.dots ?? []).length)

      view.unmount()
    }
  })

  /**
   * **카드는 발가락·손가락 고리를 건너뛴다** (`minorOutlines` · ui 시각 검증).
   *
   * 약 144×77 CSS px 카드에서 30단위 선이 고리를 메워 잉크 얼룩이 된다. 경계와 나머지
   * 획(부위 경계 · 반점 · 입)은 그대로 온다 — 종을 지는 획은 하나도 빠지지 않는다.
   */
  it('skips the minor outlines on the card — 공룡 블록 넉 장 (작은 렌더 힌트)', () => {
    for (const variationKey of ['plain', 'stegosaurus', 'pteranodon', 'triceratops']) {
      const art = silhouetteArtOf('dinosaur', variationKey)
      const minor = art.minorOutlines ?? []
      const view = render(<DesignArt theme="dinosaur" variationKey={variationKey} />)

      const drawn = Array.from(
        screen
          .getByTestId(`design-art-dinosaur-${variationKey}`)
          .querySelectorAll('path[stroke-width]'),
      ).map((path) => path.getAttribute('d'))

      expect(minor.length).toBeGreaterThan(0)
      expect(drawn).toEqual(art.outlines.filter((_, index) => !minor.includes(index)))
      expect(drawn[0]).toBe(art.outlines[0])

      view.unmount()
    }
  })

  /**
   * 동물 넷의 카드 (동물 라운드) — **코끼리만 발톱 여덟을 건너뛴다.** 발톱은 다리 표식
   * (`mark:leg-*`)이고, 고양이·강아지·물고기의 표식(수염·줄무늬·띠)은 열린 획이라 하나도
   * 빠지지 않는다.
   */
  it('skips the eight elephant toenails, and nothing on cat · dog · fish', () => {
    const elephant = silhouetteArtOf('elephant', 'plain')
    expect(elephant.minorOutlines).toHaveLength(8)
    expect(elephant.minorOutlines).toEqual([6, 7, 8, 9, 10, 11, 12, 13])

    for (const theme of ['cat', 'dog', 'elephant', 'fish'] as const) {
      const art = silhouetteArtOf(theme, 'plain')
      const minor = art.minorOutlines ?? []
      if (theme !== 'elephant') expect(minor).toHaveLength(0)

      const view = render(<DesignArt theme={theme} variationKey="plain" />)
      const drawn = Array.from(
        screen.getByTestId(`design-art-${theme}-plain`).querySelectorAll('path[stroke-width]'),
      ).map((path) => path.getAttribute('d'))

      expect(drawn).toEqual(art.outlines.filter((_, index) => !minor.includes(index)))
      view.unmount()
    }
  })

  it('draws every outline of an art without the hint — 옛 도안의 카드는 그대로다', () => {
    for (const { slug } of THEMES) {
      const art = silhouetteArtOf(slug, 'plain')
      if (art.minorOutlines !== undefined) continue
      const view = render(<DesignArt theme={slug} variationKey="plain" />)

      expect(
        screen.getByTestId(`design-art-${slug}-plain`).querySelectorAll('path[stroke-width]'),
      ).toHaveLength(art.outlines.length)

      view.unmount()
    }
  })

  /** 결정 076의 공룡 넷은 눈을 채운 경로로 든다 — 카드에도 같은 눈이 와야 한다. */
  it('draws exactly the fills the asset carries — 공룡 블록 넉 장 (결정 076)', () => {
    for (const variationKey of ['plain', 'stegosaurus', 'pteranodon', 'triceratops']) {
      const art = silhouetteArtOf('dinosaur', variationKey)
      const view = render(<DesignArt theme="dinosaur" variationKey={variationKey} />)

      const drawn = screen
        .getByTestId(`design-art-dinosaur-${variationKey}`)
        .querySelectorAll('path[fill-rule="evenodd"]')
      expect(art.fills?.length ?? 0).toBeGreaterThan(0)
      expect(drawn).toHaveLength((art.fills ?? []).length)

      view.unmount()
    }
  })
})
