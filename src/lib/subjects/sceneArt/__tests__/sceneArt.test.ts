import { describe, expect, it } from 'vitest'

import {
  areaOf,
  boxOf,
  heroPolygon,
  inkOf,
  openSpace,
  polylinesOf,
  type Pt,
} from './raster'
import {
  SCENES,
  SCENE_WIDTHS,
  hasScene,
  sceneArtOf,
  type SceneArt,
  type SceneElement,
} from '..'
import { isSceneHeroArt } from '@/lib/subjects/silhouetteArt/__tests__/sceneHeroes'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 장면 선화 열한 장의 자산 계약 (scene-reveal §6.2 · §6.3 · §6.9 · 결정 076).
 *
 * §6.9가 이미 사람과 기계의 몫을 갈라 놓았다 — N1(알아보임)·N1b(우세)·V1~V7(무서움)은
 * `/dev/art/scene`에서 눈으로 보고, 여기서는 **화면이 없으면 조용히 깨지는 치수**만
 * 붙든다. 자는 시안 라운드의 검증기(`validate2.mjs`)를 그대로 옮긴 것이라, 오너가 승인한
 * 그 그림들이 지금도 같은 수를 낸다는 것이 이 파일의 첫 일이다.
 *
 * **재는 방식 둘**: 주인공의 크기·자리는 폴리곤 수학으로 정확히(N3·N5), 잉크가 남긴
 * 빈 자리는 1/4 축척 래스터로(N10). 요소 수·레이어·굵기는 자산 자체를 읽는다.
 */

const STAGE_AREA = STAGE_VIEWBOX.width * STAGE_VIEWBOX.height

/** 이름표 띠 — 종이 안 오른쪽 250단위. 주인공은 여기를 침범하지 않는다 (결정 050 · N5). */
const NAME_BAND = 250

const layersOf = (scene: SceneArt) => scene.background.map((one) => one.layer)

/** 결정 076으로 다시 그린 주인공의 장면인가 — F4·I1을 거는 자리 (`sceneHeroes.ts`). */
const isSceneHero = (scene: SceneArt) =>
  isSceneHeroArt(silhouetteArtOf(scene.theme, scene.variationKey))

/** 짝수-홀수 안쪽 판정. */
const isInsidePolygon = (point: Pt, polygon: readonly Pt[]) => {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i]
    const b = polygon[j]
    if (a.y > point.y !== b.y > point.y) {
      const crossing = a.x + ((point.y - a.y) * (b.x - a.x)) / (b.y - a.y)
      if (point.x < crossing) inside = !inside
    }
  }
  return inside
}

/** 처음과 끝이 만나는 획 — 그 요소의 외곽이 될 수 있는 닫힌 모양. */
const isClosedLine = (line: readonly Pt[]) => {
  const first = line[0]
  const last = line[line.length - 1]
  return line.length > 2 && Math.hypot(first.x - last.x, first.y - last.y) <= 1
}

/**
 * 한 배경 요소의 **내부 표식** 수 (I1) — 같은 요소의 다른 닫힌 획 안에 통째로 든 획.
 *
 * **획 하나 = `SceneStroke` 하나**다 — N13(요소당 획 ≤ 8)과 같은 셈이다. 창살 십자처럼 한
 * 획이 서브패스 둘로 그어져도 표식은 하나이고, 그 서브패스가 전부 닫힌 외곽 안에 들어야
 * 내부 표식이다. 외곽 후보(닫힌 모양)는 서브패스 단위로 본다.
 */
const innerMarksOf = (one: SceneElement): number => {
  const strokes = one.strokes.map((stroke) => polylinesOf(stroke.d))
  const shapes = strokes.flatMap((lines, owner) =>
    lines.filter(isClosedLine).map((shape) => ({ shape, owner })),
  )
  return strokes.filter((lines, index) =>
    lines.every((line) =>
      shapes.some(
        ({ shape, owner }) =>
          owner !== index && line.every((point) => isInsidePolygon(point, shape)),
      ),
    ),
  ).length
}

/** 반복 무리의 낱개 수 — 이름 끝의 `×3`이 적어 둔다. 표기가 없으면 하나다 (N7). */
const itemsOf = (name: string): number => {
  const marked = /×(\d+)$/.exec(name)
  return marked === null ? 1 : Number(marked[1])
}

/**
 * **굵기 표 — 결정 076 · scene-hero-art F절.**
 *
 * 주인공은 **한 굵기**(F1 18)이고 배경은 근·중경·지평선 16(F2) · 원경 14(F3)다. 두 hero
 * 값이 같아졌어도 필드는 둘 다 남는다 — 렌더 규약(`outlines[0]`은 heroEdge, 나머지는
 * heroDetail)이 그대로라서, 한 값만 바꾸면 경계만 굵어지는 그림이 돌아온다.
 */
describe('SCENE_WIDTHS — 결정 076의 한 굵기 체계 (F1~F3)', () => {
  it('주인공 18 한 굵기 · 근중경과 지평선 16 · 원경 14', () => {
    expect(SCENE_WIDTHS).toEqual({
      heroEdge: 18,
      heroDetail: 18,
      nearMid: 16,
      far: 14,
      horizon: 16,
    })
  })

  it('위계는 한 단씩 — 주인공 ≥ 근경 > 원경, 어떤 선도 14 아래로 내려가지 않는다 (F5 · F6)', () => {
    expect(SCENE_WIDTHS.heroEdge).toBeGreaterThanOrEqual(SCENE_WIDTHS.nearMid)
    expect(SCENE_WIDTHS.nearMid).toBeGreaterThan(SCENE_WIDTHS.far)
    expect(Math.min(...Object.values(SCENE_WIDTHS))).toBeGreaterThanOrEqual(14)
  })
})

/** I1 셈의 자 — 결정 077이 승인한 정의를 획(`SceneStroke`) 단위로 (N13과 같은 셈). */
describe('innerMarksOf — I1 내부 표식 셈', () => {
  const frame = 'M 0 0 L 300 0 L 300 300 L 0 300 Z'

  it('닫힌 외곽 안에 통째로 든 획만 센다 — 외곽 자체와 밖으로 뻗는 획은 세지 않는다', () => {
    const one: SceneElement = {
      name: '창',
      layer: 'mid',
      strokes: [
        { d: frame, width: 16 },
        { d: 'M 100 100 L 200 100', width: 16 },
        { d: 'M 150 150 L 150 450', width: 16 },
      ],
    }
    expect(innerMarksOf(one)).toBe(1)
  })

  it('서브패스 둘로 그은 십자도 한 획이다 — N13의 획 셈과 같다', () => {
    const one: SceneElement = {
      name: '창',
      layer: 'mid',
      strokes: [
        { d: frame, width: 16 },
        { d: 'M 150 50 L 150 250 M 50 150 L 250 150', width: 16 },
      ],
    }
    expect(innerMarksOf(one)).toBe(1)
  })
})

describe('SCENES — 열한 장면 (scene-reveal §6 · 결정 076)', () => {
  /**
   * 카탈로그 순서 그대로이고, **공룡은 넉 장 · 동물은 석 장**이다. 결정 076이 공룡 종 셋을,
   * 동물 라운드가 강아지·코끼리를 장면 주인공으로 다시 그리면서 두 블록 전체가 긁기 종이가
   * 됐다. 카테고리 안에서는 대표 다음 풀 순서다.
   */
  it('카테고리 순서 그대로 — 공룡 넉 장, 동물 석 장', () => {
    expect(SCENES.map((scene) => scene.theme)).toEqual([
      'dinosaur',
      'dinosaur',
      'dinosaur',
      'dinosaur',
      'cat',
      'dog',
      'elephant',
      'car',
      'flower',
      'fish',
      'rocket',
    ])
  })

  /** 종 장면의 변주키는 종 슬러그다 — `silhouetteArtOf`가 그대로 종 실루엣으로 푼다. */
  it('공룡 넉 장은 대표와 종 셋 — 종 장면의 변주키는 종 슬러그다', () => {
    expect(
      SCENES.filter((scene) => scene.theme === 'dinosaur').map((scene) => scene.variationKey),
    ).toEqual(['plain', 'stegosaurus', 'pteranodon', 'triceratops'])
  })

  it('공룡 밖의 일곱 장은 테마 자신의 도안이 주인공이다 — 동물 석 장도 plain', () => {
    for (const scene of SCENES.filter((one) => one.theme !== 'dinosaur')) {
      expect(scene.variationKey).toBe('plain')
    }
  })

  it('도안 하나에 장면 하나 — 같은 (테마, 변주키)가 두 번 오지 않는다', () => {
    const keys = SCENES.map((scene) => `${scene.theme}/${scene.variationKey}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  /**
   * **없으면 없다고 답한다** — 폴백을 두지 않는 것이 자산 게이트다 (§11 · 결정 059).
   *
   * 실루엣 쪽은 모르는 도안에 테마 실루엣으로 답하지만, 장면은 몇 장뿐이라 폴백이
   * 곧 다른 소재의 종이가 된다.
   */
  it('장면 없는 도안에는 null — 그것이 자산 게이트다 (§11)', () => {
    expect(sceneArtOf('butterfly')).toBeNull()
    expect(hasScene('butterfly')).toBe(false)
    expect(sceneArtOf('apple')).toBeNull()
    expect(sceneArtOf('dinosaur', 'football')).toBeNull()

    expect(hasScene('dinosaur')).toBe(true)
    expect(hasScene('dinosaur', null)).toBe(true)
    expect(sceneArtOf('dinosaur', 'stegosaurus')?.variationKey).toBe('stegosaurus')
    expect(sceneArtOf('rocket', 'plain')?.theme).toBe('rocket')
  })
})

describe.each(SCENES.map((scene) => [`${scene.theme}/${scene.variationKey}`, scene] as const))(
  '%s 장면',
  (_design, scene) => {
    const polygon = heroPolygon(scene)
    const box = boxOf(polygon)
    const area = areaOf(polygon)

    /**
     * **N3 (크기)** — 면적 ≥ 무대의 15%, 그리고 높이 ≥ 50% 또는 폭 ≥ 45%.
     *
     * 실루엣 채움의 22%·높이 60%에서 내린 값이다 (§6.2). 배경이 자리를 요구하고,
     * 레퍼런스 실측(유니콘 ≈20% · 수탉 ≈18% · 우주비행사 ≈15%)이 그 아래를 정했다.
     */
    it('주인공이 무대의 15%를 차지한다 (N3)', () => {
      expect(area / STAGE_AREA).toBeGreaterThanOrEqual(0.15)
      expect(
        box.height >= 0.5 * STAGE_VIEWBOX.height || box.width >= 0.45 * STAGE_VIEWBOX.width,
      ).toBe(true)
    })

    /**
     * **N5 (배치)** — 중심이 가로 40~60% · 세로 35~70%, 이름표 띠는 침범하지 않는다.
     *
     * 중앙 우세가 판정을 받친다 (§5.1): 아이가 아무렇게나 그은 획도 주인공을 자주
     * 지나야 C 조건이 산다. 이름표 띠는 마스킹테이프가 붙을 자리이고, **배경 선은
     * 지나가도 좋다** — 테이프가 배경 위에 붙는 것은 맞는 물리다.
     */
    it('주인공이 가운데에 서고 이름표 띠를 비운다 (N5)', () => {
      const cx = (box.minX + box.maxX) / 2 / STAGE_VIEWBOX.width
      const cy = (box.minY + box.maxY) / 2 / STAGE_VIEWBOX.height

      expect(cx).toBeGreaterThanOrEqual(0.4)
      expect(cx).toBeLessThanOrEqual(0.6)
      expect(cy).toBeGreaterThanOrEqual(0.35)
      expect(cy).toBeLessThanOrEqual(0.7)
      expect(box.maxX).toBeLessThanOrEqual(STAGE_VIEWBOX.width - NAME_BAND)
    })

    /**
     * **F4 (최소 크기 · 결정 076)** — 장면 주인공은 높이 ≥ 무대의 55% **또는** 폭 ≥ 55%.
     *
     * 한 굵기(18)에서 반점·발가락 고리가 뭉치지 않는 하한이다. 076으로 다시 그린 주인공에만
     * 건다 — 옛 그림체의 주인공은 디테일이 적어 N3의 문턱으로 충분하다.
     */
    it.runIf(isSceneHero(scene))('주인공이 무대의 55%를 가로나 세로로 채운다 (F4)', () => {
      expect(
        box.height >= 0.55 * STAGE_VIEWBOX.height || box.width >= 0.55 * STAGE_VIEWBOX.width,
      ).toBe(true)
    })

    /**
     * **I1 (디테일 대비 · 결정 076)** — 배경 요소의 내부 표식은 낱개당 셋까지.
     *
     * 주인공만 내부가 풍부해야 시선이 주인공에 먼저 간다. **내부 표식**은 같은 요소의 닫힌
     * 외곽 안에 통째로 들어가는 획이다(구름 안의 결 한 줄, 해 테두리 안의 원) — 외곽 자체와
     * 외곽 밖으로 뻗는 획(해의 살, 나무 기둥)은 세지 않는다. 반복 무리는 낱개 하나당 센다.
     */
    it.runIf(isSceneHero(scene))('배경 요소의 내부 표식이 낱개당 셋까지다 (I1)', () => {
      for (const one of scene.background) {
        expect(innerMarksOf(one) / itemsOf(one.name)).toBeLessThanOrEqual(3)
      }
    })

    /**
     * **N6 (밀도)** — 배경 요소 넷에서 아홉. 반복 무리는 하나로 센다.
     *
     * 하한 4는 오너 지시 2("디테일이 살아있는 배경") — 지평선 하나는 장면이 아니다.
     * 상한은 처음 8이었고 시안 라운드에서 **9로 올렸다**: 8은 레퍼런스 최다(9)가
     * N1b를 깬 사례에서 나온 수였는데, 그 사례가 깨진 진짜 이유는 개수가 아니라
     * 굵기였다. 굵기를 절반으로 내리고 나니 아홉이 서도 시선이 헤매지 않는다.
     */
    it('배경 요소가 넷에서 아홉이다 (N6 · 개정)', () => {
      expect(scene.background.length).toBeGreaterThanOrEqual(4)
      expect(scene.background.length).toBeLessThanOrEqual(9)
    })

    /** **N7 (반복)** — 한 종류의 반복 장식은 셋까지 (결정 058 ②의 장면판). */
    it('반복 무리는 셋을 넘지 않는다 (N7)', () => {
      for (const one of scene.background) {
        expect(itemsOf(one.name)).toBeLessThanOrEqual(3)
      }
    })

    /**
     * **N8 (레이어당)** — `far` ≤ 3 · `mid` ≤ 3 · `near` ≤ 2.
     *
     * 한 깊이 띠에 넷이 서면 그 띠가 벽이 되고 깊이가 사라진다. `ground`에 상한이 없는
     * 것은 그 레이어가 지평선 한 줄이기 때문이다 (§6.1).
     */
    it('한 깊이 띠에 너무 많이 서지 않는다 (N8)', () => {
      const layers = layersOf(scene)
      expect(layers.filter((one) => one === 'far').length).toBeLessThanOrEqual(3)
      expect(layers.filter((one) => one === 'mid').length).toBeLessThanOrEqual(3)
      expect(layers.filter((one) => one === 'near').length).toBeLessThanOrEqual(2)
      expect(layers.filter((one) => one === 'ground').length).toBeLessThanOrEqual(1)
    })

    /**
     * **N10 (쉴 자리 · 칠할 자리)** — 열린 자리 ≥ 35%, 그중 한 덩어리 ≥ 15%.
     *
     * 미학이 아니라 두 요구다 (§6.3): 팔 전체를 크게 움직이는 시기에 잘게 나뉜 장면은
     * 큰 동작에 보상을 주지 않고, **자산에 색이 없으므로 넓은 빈 자리가 곧 하늘이고
     * 땅이다.** 채움 루프의 20%에서 올린 값이 이것이다.
     */
    it('칠할 자리가 넓게 열려 있다 (N10)', () => {
      const { open, biggest } = openSpace(inkOf(scene))

      expect(open).toBeGreaterThanOrEqual(0.35)
      expect(biggest).toBeGreaterThanOrEqual(0.15)
    })

    /**
     * **N16 (굵기 위계)** — 굵기는 `SCENE_WIDTHS`의 값만 쓴다.
     *
     * 자산에 색이 없으므로 굵기가 유일한 위계 수단이고(Q3), 값이 하나라도 표 밖으로
     * 새면 그 요소만 다른 깊이에 선다. 레이어와 굵기의 짝까지 함께 잰다.
     */
    it('굵기가 표 안의 값뿐이다 (N16)', () => {
      const expected = {
        ground: SCENE_WIDTHS.horizon,
        far: SCENE_WIDTHS.far,
        mid: SCENE_WIDTHS.nearMid,
        near: SCENE_WIDTHS.nearMid,
      } as const

      for (const one of scene.background) {
        for (const stroke of one.strokes) {
          expect(stroke.width).toBe(expected[one.layer])
        }
      }
      for (const stroke of scene.hero.extraStrokes ?? []) {
        expect(stroke.width).toBe(SCENE_WIDTHS.heroDetail)
      }
    })

    /**
     * **L5** — 장면의 선은 무대 안에서 끝난다. 끊긴 선은 "덜 그려진 것"이다.
     *
     * 예외는 **무대를 가로지르는 선**, 곧 `ground`의 지평선·물결선뿐이다. 그 선들은
     * 좌우 밖으로 넘어가야 잘린 자국 없이 무대를 건너므로 가로 자를 대지 않는다 —
     * 세로로는 그것들도 무대 안에 있어야 한다.
     */
    it('선이 무대 밖으로 새지 않는다 (L5)', () => {
      const bleed = 40
      for (const one of scene.background) {
        for (const stroke of one.strokes) {
          for (const line of polylinesOf(stroke.d)) {
            const strokeBox = boxOf(line)
            expect(strokeBox.minY).toBeGreaterThanOrEqual(-bleed)
            expect(strokeBox.maxY).toBeLessThanOrEqual(STAGE_VIEWBOX.height + bleed)
            if (one.layer === 'ground') continue
            expect(strokeBox.minX).toBeGreaterThanOrEqual(-bleed)
            expect(strokeBox.maxX).toBeLessThanOrEqual(STAGE_VIEWBOX.width + bleed)
          }
        }
      }
    })
  },
)
