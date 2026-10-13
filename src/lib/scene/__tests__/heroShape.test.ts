import { describe, expect, it } from 'vitest'

import { heroShapeOf, transformPath } from '../heroShape'
import { createFillTally } from '@/lib/fill/coverage'
import { SCENES, sceneArtOf } from '@/lib/subjects/sceneArt'
import { regionPolygon, pointInPolygon } from '@/lib/paint/regions'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'

/**
 * 주인공 형상 — 실루엣 자산을 장면이 놓은 자리로 옮긴 것 (scene-reveal §5.1 · §6.6).
 *
 * 판정 C가 재는 것이 이 형상 안이고, S5에서 아이의 색을 오려내는 것도 이 형상이다.
 * **자산을 고치지 않는다** — 같은 실루엣이 단계 2에서는 무대를 가득 채우고 장면에서는
 * 제자리에 서는 것뿐이라, 옮기는 일은 좌표 변환 하나로 끝난다.
 */
describe('transformPath — 자산 좌표를 무대 좌표로', () => {
  it('배율과 이동을 좌표마다 먹인다 — 명령은 그대로다', () => {
    expect(transformPath('M 0 0 C 10 0 10 10 0 10 Z', 2, 5, 7)).toBe(
      'M 5 7 C 25 7 25 27 5 27 Z',
    )
  })

  it('배율 1·이동 0이면 같은 path다', () => {
    const d = 'M 100 200 C 300 400 500 600 700 800 Z'
    expect(transformPath(d, 1, 0, 0)).toBe(d)
  })

  it('쉼표로 적힌 좌표도 같은 답이다', () => {
    expect(transformPath('M 0,0 C 10,0 10,10 0,10 Z', 1, 1, 2)).toBe(
      'M 1 2 C 11 2 11 12 1 12 Z',
    )
  })

  /**
   * 읽지 못하는 path는 **그대로 돌려준다** (CLAUDE.md 규칙 4).
   *
   * 던지면 그 종이가 아이 앞에서 사라진다. 변환되지 않은 형상은 판정이 헐거워질 뿐이고,
   * 그 오차는 아이 쪽으로 기운다.
   */
  it('상대 명령이 섞인 path는 손대지 않는다 — 던지지 않는다', () => {
    expect(transformPath('M 0 0 l 10 10', 2, 0, 0)).toBe('M 0 0 l 10 10')
    expect(transformPath('', 2, 3, 4)).toBe('')
  })
})

describe('heroShapeOf — 장면이 놓은 자리의 주인공', () => {
  const scene = sceneArtOf('dinosaur')!

  it('자산의 형상을 장면의 배율·자리로 옮긴다', () => {
    const art = silhouetteArtOf(scene.theme, scene.variationKey)

    expect(heroShapeOf(scene)).toBe(
      transformPath(art.silhouette, scene.hero.scale, scene.hero.tx, scene.hero.ty),
    )
  })

  /** 옮긴 형상은 무대 안에 선다 — 판정 C가 무대 밖을 세면 임계가 영영 오지 않는다. */
  it('옮긴 형상의 안쪽 점은 무대 안이다', () => {
    const polygon = regionPolygon(heroShapeOf(scene))
    expect(polygon.length).toBeGreaterThan(3)

    for (const point of polygon) {
      expect(point.x).toBeGreaterThanOrEqual(0)
      expect(point.x).toBeLessThanOrEqual(1900)
      expect(point.y).toBeGreaterThanOrEqual(0)
      expect(point.y).toBeLessThanOrEqual(1000)
    }
  })

  /** 자산 좌표 그대로 재면 다른 자리를 잰다 — 그래서 변환이 판정의 일부다. */
  it('변환 전 형상과 같지 않다 — 장면의 주인공은 자리를 옮겨 서 있다', () => {
    const art = silhouetteArtOf(scene.theme, scene.variationKey)
    const centre = { x: 950, y: 500 }

    expect(heroShapeOf(scene)).not.toBe(art.silhouette)
    /* 중앙 우세(N5) — 무대 한가운데는 주인공 안이다. */
    expect(pointInPolygon(centre, regionPolygon(heroShapeOf(scene)))).toBe(true)
  })
})

/**
 * **합집합 실루엣으로도 판정 C와 S5가 선다** (결정 076 · scene-hero-art D4).
 *
 * 076의 주인공은 시각 선화(부위 조립)와 판정 형상(부위 합집합)이 갈렸다. 판정 C·주인공
 * 마무리·S5 오려냄은 전부 `heroShapeOf`의 닫힌 형상 하나를 보므로, 합집합 실루엣이 그
 * 자리에 그대로 들어가는지 — 읽히고, 옮겨지고, 셀 수 있는지 — 장면 아홉 전부에 묻는다.
 */
/** 신발끈 공식 — 되돌아오는 점을 전제하지 않는다. */
const areaOf = (points: readonly { x: number; y: number }[]) => {
  let sum = 0
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    sum += a.x * b.y - b.x * a.y
  }
  return Math.abs(sum) / 2
}

describe.each(SCENES.map((scene) => [`${scene.theme}/${scene.variationKey}`, scene] as const))(
  'heroShapeOf — %s',
  (_design, scene) => {
    const art = silhouetteArtOf(scene.theme, scene.variationKey)
    const { scale } = scene.hero

    it('자산 형상을 읽어 장면 자리로 옮긴다 — 넓이가 배율의 제곱만큼 준다', () => {
      const shape = heroShapeOf(scene)
      /* 읽지 못한 path는 그대로 돌아온다 — 같으면 변환이 일어나지 않은 것이다. */
      expect(shape).not.toBe(art.silhouette)

      const moved = regionPolygon(shape)
      expect(moved.length).toBeGreaterThan(3)
      for (const point of moved) {
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThanOrEqual(1900)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeLessThanOrEqual(1000)
      }

      const original = areaOf(regionPolygon(art.silhouette))
      expect(areaOf(moved) / (original * scale * scale)).toBeCloseTo(1, 2)
    })

    /** 판정 C의 자 — 주인공 안 셀이 있고, 무대를 다 쓸면 안쪽이 전부 열린다. */
    it('판정 C가 주인공 안을 센다 — 무대를 다 쓸면 안쪽이 1이 된다', () => {
      const tally = createFillTally(heroShapeOf(scene))
      expect(tally.progress().inside).toBe(0)

      for (let y = 0; y <= 1000; y += 50) {
        tally.extend({ x: 0, y }, { x: 1900, y }, 60)
      }
      expect(tally.progress().inside).toBe(1)
    })
  },
)
