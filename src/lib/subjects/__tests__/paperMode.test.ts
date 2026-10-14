import { describe, expect, it } from 'vitest'

import { paperModeOf, sceneSlugOf } from '../paperMode'
import { SCENES, hasScene, sceneArtOf } from '../sceneArt'

/**
 * 종이 한 장의 모드 — 장면 자산이 정한다 (scene-reveal §11 단계 4 · 결정 059).
 *
 * 목록도 판도 바뀌지 않는다. 바뀌는 것은 **그 종이 위에서 손이 하는 일**뿐이고, 장면이
 * 있는 도안은 긁고 없는 도안은 칠한다 — 공룡·동물·바다 블록은 전부 긁기이고(결정 076 ·
 * 동물 라운드), 다른 블록은 대표만 긁고 그 뒤의 도안은 채움 루프로 이어진다.
 */
describe('paperModeOf', () => {
  it('장면이 있는 도안은 긁는 종이다', () => {
    for (const scene of SCENES) {
      expect(paperModeOf(scene.theme, scene.variationKey)).toBe('scene')
    }
  })

  it('장면이 없는 도안은 칠하는 종이다 — 현행 채움 루프 그대로', () => {
    expect(paperModeOf('butterfly', 'plain')).toBe('silhouette')
    expect(paperModeOf('apple', 'plain')).toBe('silhouette')
    expect(paperModeOf('cat', 'hat')).toBe('silhouette')
  })

  /**
   * **공룡 블록은 넉 장 전부 긁는 종이다** (결정 076). 종 셋이 장면 주인공으로 다시
   * 그려지면서 종 장면이 생겼고, 소품 변주는 자기 실루엣이 없어 목록에 오르지 않는다.
   */
  it('공룡 종 셋은 긁는 종이다 — 종 장면이 있다 (결정 076)', () => {
    expect(paperModeOf('dinosaur', 'stegosaurus')).toBe('scene')
    expect(paperModeOf('dinosaur', 'pteranodon')).toBe('scene')
    expect(paperModeOf('dinosaur', 'triceratops')).toBe('scene')
  })

  /**
   * **동물 블록과 바다 블록도 전부 긁는 종이다** (동물 라운드). 강아지·코끼리가 장면을
   * 얻었고, 물고기는 대표 장면 그대로다. 칠하는 종이는 자연 블록(나비·사과)에 남는다.
   */
  it('고양이·강아지·코끼리·물고기는 긁는 종이다 (동물 라운드)', () => {
    for (const theme of ['cat', 'dog', 'elephant', 'fish'] as const) {
      expect(paperModeOf(theme, 'plain')).toBe('scene')
    }
  })

  it('변주키가 없으면 대표 도안을 묻는 것과 같다', () => {
    expect(paperModeOf('dinosaur')).toBe('scene')
    expect(paperModeOf('dinosaur', null)).toBe('scene')
  })

  /** 게이트가 둘로 갈리면 화면이 고른 모드와 자산이 있는 모드가 어긋난다. */
  it('자산 게이트와 같은 답을 낸다', () => {
    const asked = [
      ['dinosaur', 'plain'],
      ['dinosaur', 'triceratops'],
      ['cat', 'plain'],
      ['apple', 'plain'],
    ] as const

    for (const [theme, variationKey] of asked) {
      expect(paperModeOf(theme, variationKey) === 'scene').toBe(hasScene(theme, variationKey))
    }
  })
})

describe('sceneSlugOf — 서랍에 남는 장면의 이름 (§2.3)', () => {
  it('도안 한 쌍이 곧 이름이다', () => {
    expect(sceneSlugOf(sceneArtOf('dinosaur')!)).toBe('dinosaur/plain')
    expect(sceneSlugOf(sceneArtOf('rocket')!)).toBe('rocket/plain')
  })

  it('종 장면의 이름은 종 슬러그를 든다 (결정 076)', () => {
    expect(sceneSlugOf(sceneArtOf('dinosaur', 'pteranodon')!)).toBe('dinosaur/pteranodon')
  })

  it('열한 장면의 이름이 서로 다르다 — 갤러리가 같은 장면 둘을 보지 않는다', () => {
    expect(new Set(SCENES.map(sceneSlugOf)).size).toBe(SCENES.length)
  })
})
