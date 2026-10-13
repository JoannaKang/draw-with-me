import { describe, expect, it } from 'vitest'

import { DINOSAUR_SPECIES, SILHOUETTES } from '..'

/**
 * 공룡 종 블록의 자리 (scratch-loop §8.6 · 결정 059 · 결정 061).
 *
 * **종 하나하나의 선화 계약은 이 파일을 떠났다** (결정 076). 스테고·프테라·트리케라는
 * 브라키오와 함께 장면 주인공 규칙(scene-hero-art)으로 다시 그려졌고, 그 치수는
 * `sceneHeroArt.test.ts`가 잰다 — 이 파일에 있던 R5(무대 채우기) · R6(붓 폭) · 결정 058
 * 디테일 5조 · 카와이 몸틀의 형상 자(혹 다리 둘 · 골판 셋 · 대칭 날개 · 큰 점 눈)는 장면
 * 주인공에서 폐지된 조항이다.
 *
 * 남는 것은 **블록의 모양**뿐이다: 종은 셋이고, 테마가 아니며, 서로 다른 그림이다.
 */
describe('the dinosaur species block (§8.6)', () => {
  it('holds exactly the three species the block asks for', () => {
    expect(Object.keys(DINOSAUR_SPECIES)).toEqual([
      'stegosaurus',
      'pteranodon',
      'triceratops',
    ])
  })

  it('stays out of the theme registry — 종은 테마가 아니다', () => {
    const themed = Object.values(SILHOUETTES)
    for (const art of Object.values(DINOSAUR_SPECIES)) {
      expect(themed).not.toContain(art)
    }
  })

  it('draws every species differently from the representative dinosaur (R3′)', () => {
    const shapes = [
      SILHOUETTES.dinosaur.silhouette,
      ...Object.values(DINOSAUR_SPECIES).map((art) => art.silhouette),
    ]
    expect(new Set(shapes).size).toBe(shapes.length)
  })

  it('names the dinosaur theme on every species — 종은 공룡 테마 안의 도안이다', () => {
    for (const art of Object.values(DINOSAUR_SPECIES)) expect(art.theme).toBe('dinosaur')
  })
})
