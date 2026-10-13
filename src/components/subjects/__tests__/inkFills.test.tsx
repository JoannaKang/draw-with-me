import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { DesignArt } from '../DesignArt'
import { SceneHero, SceneInk } from '../SceneLines'
import SilhouettePage from '@/app/dev/art/silhouette/page'
import type { SceneArt } from '@/lib/subjects/sceneArt'
import type { SilhouetteArt } from '@/lib/subjects/silhouette'

/**
 * 채운 경로(`fills`)가 실루엣 자산을 그리는 **모든 자리**에 온다 (결정 076).
 *
 * 점(`dots`)을 그리던 자리가 그대로 채움의 자리다(결정 067): 카드 · 장면 주인공 ·
 * SF 공개 · S5 무대 · 검수대. 하나라도 빠지면 그 화면에서만 눈이 없는 그림이 선다 —
 * 아이가 고른 카드와 종이에 오는 그림이 갈라진다. SF·S5는 자산을 prop으로 받으므로
 * 각자의 테스트 파일에 있고, 여기는 `silhouetteArtOf`/`silhouetteArtFor`로 자산을
 * 집는 세 자리를 같은 가짜 자산으로 잰다.
 */

const FIXTURE = vi.hoisted(() => {
  const square = (left: number, top: number, size: number) =>
    `M ${left} ${top} C ${left + size} ${top} ${left + size} ${top} ${left + size} ${top} ` +
    `C ${left + size} ${top + size} ${left + size} ${top + size} ${left + size} ${top + size} ` +
    `C ${left} ${top + size} ${left} ${top + size} ${left} ${top + size} Z`

  const silhouette = square(100, 100, 1600)
  const art = {
    theme: 'dinosaur',
    silhouette,
    outlines: [silhouette, 'M 400 400 C 500 380 600 380 700 400'],
    /* 반사광 구멍을 둘째 서브패스로 든 눈 하나 + 콧구멍 하나. */
    fills: [`${square(1200, 300, 60)} ${square(1210, 310, 15)}`, square(1400, 400, 12)],
    dots: [{ cx: 900, cy: 600, r: 50 }],
    /* 작은 렌더에서 생략할 획 — 카드만 건너뛰고 나머지 자리는 전부 긋는다. */
    minorOutlines: [1],
  }
  return { art }
})

const ART = FIXTURE.art as SilhouetteArt

vi.mock('@/lib/subjects/silhouette', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/subjects/silhouette')>()
  return {
    ...actual,
    silhouetteArtOf: () => FIXTURE.art,
    silhouetteArtFor: () => FIXTURE.art,
  }
})

const SCENE: SceneArt = {
  theme: 'dinosaur',
  variationKey: 'plain',
  hero: { scale: 0.5, tx: 100, ty: 50 },
  background: [],
}

/** 그 자리의 채움·점·획이 문서 순서로 어떻게 놓였는가. */
const layering = (root: Element) =>
  Array.from(root.querySelectorAll('path, circle'))
    .filter((node) => node.tagName === 'circle' || node.getAttribute('fill-rule') === 'evenodd' || node.hasAttribute('stroke-width'))
    .map((node) =>
      node.tagName === 'circle'
        ? 'dot'
        : node.getAttribute('fill-rule') === 'evenodd'
          ? 'fill'
          : 'outline',
    )

const expectFills = (root: Element) => {
  const drawn = Array.from(root.querySelectorAll('path[fill-rule="evenodd"]'))
  expect(drawn.map((node) => node.getAttribute('d'))).toEqual(ART.fills)
  for (const node of drawn) {
    expect(node.closest('[fill="var(--color-outline-ink)"]')).not.toBeNull()
  }
}

describe('fills — 실루엣 자산을 그리는 모든 자리 (결정 076)', () => {
  /*
   * 카드는 작은 렌더라 `minorOutlines`의 획(여기서는 [1])을 건너뛴다 — 경계는 남는다.
   */
  it('카드(DesignArt)가 채운 경로를 잉크로, 획 다음·점 앞에 그린다 — 작은 획은 건너뛴다', () => {
    render(<DesignArt theme="dinosaur" variationKey="plain" />)
    const card = screen.getByTestId('design-art-dinosaur-plain')

    expectFills(card)
    expect(layering(card)).toEqual(['outline', 'fill', 'fill', 'dot'])
    expect(card.querySelector(`path[d="${ART.outlines[0]}"][stroke-width]`)).not.toBeNull()
    expect(card.querySelector(`path[d="${ART.outlines[1]}"]`)).toBeNull()
  })

  /**
   * 장면 주인공 — 채움은 변환 **안쪽**에서 자산 로컬 좌표 그대로 그린다. 변환이 배율을
   * 함께 먹이므로 화면에서는 눈도 주인공과 같은 비율로 줄어든다 (점과 같은 규약).
   */
  it('장면 주인공(SceneHero)이 채운 경로를 변환 안쪽에서, 획 다음·점 앞에 그린다 — 획은 전부', () => {
    const { container } = render(
      <svg>
        <SceneInk>
          <SceneHero scene={SCENE} />
        </SceneInk>
      </svg>,
    )
    const hero = container.querySelector('[data-testid="scene-hero"]') as Element

    expectFills(hero)
    for (const node of Array.from(hero.querySelectorAll('path[fill-rule="evenodd"]'))) {
      expect(node.getAttribute('stroke-width')).toBeNull()
      expect(node.closest('[stroke="none"]')).not.toBeNull()
    }
    expect(layering(hero)).toEqual(['outline', 'outline', 'fill', 'fill', 'dot'])
  })

  it('검수대(/dev/art/silhouette)도 같은 채움을 그린다 — 획은 전부', async () => {
    render(await SilhouettePage({ searchParams: Promise.resolve({ theme: 'all' }) }))
    const one = screen.getByTestId('silhouette-dinosaur-fill')

    expectFills(one)
    expect(layering(one)).toEqual(['outline', 'outline', 'fill', 'fill', 'dot'])
  })
})
