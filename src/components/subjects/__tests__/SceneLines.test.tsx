import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SceneHero, SceneInk } from '../SceneLines'
import { SCENES, SCENE_WIDTHS, sceneArtOf } from '@/lib/subjects/sceneArt'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'

/**
 * 장면 주인공 렌더 — **`outlines[0]` = 경계라는 가정이 장면에서는 굵기 말고 아무것도 정하지
 * 않는다** (결정 076).
 *
 * 그 가정은 실루엣 채움(SF)의 공개 연출이 세운 것이다: `outlines[0]`을 실루엣 경계 굵기
 * (`OUTLINE_WIDTH`)로, 나머지를 정체성 획 굵기로 긋는다(`FillingBoard` · `ScratchAliveBoard` ·
 * `DesignArt` · 검수대). 장면에서 그 가정이 닿는 곳은 `SceneHero`의 굵기 하나뿐이고
 * (`heroEdge` 대 `heroDetail`), 결정 076에서 두 값이 같아졌으므로 장면의 주인공은 획마다
 * **같은 굵기**로 선다 — 순서가 어떻든 같은 그림이다. 잘라내기(N17)는 `outlines[0]`이 아니라
 * 판정 실루엣과 `outlines[1..]`을 쓴다.
 */
const strokedPaths = (root: Element) =>
  Array.from(root.querySelectorAll('path[stroke-width]'))

describe.each(SCENES.map((scene) => [`${scene.theme}/${scene.variationKey}`, scene] as const))(
  'SceneHero — %s',
  (_design, scene) => {
    const art = silhouetteArtOf(scene.theme, scene.variationKey)

    const mount = () =>
      render(
        <svg>
          <SceneInk>
            <SceneHero scene={scene} />
          </SceneInk>
        </svg>,
      ).container.querySelector('[data-testid="scene-hero"]') as Element

    it('자산의 획을 하나도 빠짐없이 긋는다 — 경계 + 나머지 + 장면 전용 추가 획', () => {
      expect(strokedPaths(mount())).toHaveLength(
        art.outlines.length + (scene.hero.extraStrokes ?? []).length,
      )
    })

    it('경계와 나머지 획이 무대에서 같은 굵기다 — outlines[0] 가정이 그림을 가르지 않는다', () => {
      const onStage = strokedPaths(mount()).map(
        (path) => Number(path.getAttribute('stroke-width')) * scene.hero.scale,
      )
      for (const width of onStage) expect(width).toBeCloseTo(SCENE_WIDTHS.heroEdge, 6)
    })

    it('채운 경로를 자산이 든 만큼 그린다 (결정 076)', () => {
      expect(mount().querySelectorAll('path[fill-rule="evenodd"]')).toHaveLength(
        (art.fills ?? []).length,
      )
    })
  },
)

describe('공룡 넉 장의 주인공 — 076 아트가 장면에 선다', () => {
  it.each(['plain', 'stegosaurus', 'pteranodon', 'triceratops'])(
    'dinosaur/%s — 눈을 채운 경로로 든다',
    (variationKey) => {
      const scene = sceneArtOf('dinosaur', variationKey)!
      const { container } = render(
        <svg>
          <SceneInk>
            <SceneHero scene={scene} />
          </SceneInk>
        </svg>,
      )
      const hero = container.querySelector('[data-testid="scene-hero"]') as Element

      expect(hero.querySelectorAll('path[fill-rule="evenodd"]').length).toBeGreaterThan(0)
      expect(hero.querySelectorAll('circle')).toHaveLength(0)

      /* 작은 렌더 힌트(minorOutlines)는 카드만의 것이다 — 장면은 발가락 고리까지 전부 긋는다. */
      const art = silhouetteArtOf('dinosaur', variationKey)
      const drawn = strokedPaths(hero).map((path) => path.getAttribute('d'))
      expect(art.minorOutlines?.length ?? 0).toBeGreaterThan(0)
      for (const index of art.minorOutlines ?? []) expect(drawn).toContain(art.outlines[index])
    },
  )
})
