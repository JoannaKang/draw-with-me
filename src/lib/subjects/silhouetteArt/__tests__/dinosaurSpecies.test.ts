import { describe, expect, it } from 'vitest'

import { itKeepsTheSilhouetteContract } from './contract'
import {
  boundingBox,
  closedPolygon,
  gapBetween,
  narrowestWaist,
  pathLength,
  polygonArea,
  polylineOf,
  subpathsOf,
} from './geometry'
import { DINOSAUR_SPECIES, SILHOUETTES, type DinosaurSpecies } from '..'
import { IDENTITY_WIDTH } from '@/lib/subjects/silhouette'
import { distanceToPolyline, samplePath } from '@/lib/tracing/centreline'
import { GUIDE_WIDTH, STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 공룡 종 3종의 자산 계약 (scratch-loop §8.6 · §10.4 A4 · 결정 059).
 *
 * A4가 사람과 기계의 몫을 갈라 놓았다: R1(알아보임)·R2(자세)·R10(안전)은 `/dev/art/
 * silhouette`에서 사람이 보고, 여기서 붙드는 것은 **화면이 없으면 깨지는 치수**다.
 * 자리표시자 다섯에는 걸지 않은 R5·R6을 이 셋에는 거는데(결정 055가 “실작 교체
 * 라운드에서 붙인다”고 미뤄 둔 그것이다), 이유는 단순하다 — 이 셋은 실작이다.
 *
 * 무대 채움(R5)의 기준이 종마다 갈리는 것도 §8.6이 미리 정해 두었다: 프테라노돈은
 * 바운딩 박스가 가로로 넓으므로 높이 60% 대신 **폭**으로 잰다.
 */

/** 붓 굵기 1.6 W가 지나가려면 내부가 2 W여야 한다 (R6). W는 좌표 단위 그대로다. */
const MIN_WAIST = 2 * GUIDE_WIDTH

/** 정체성 획은 자기 굵기의 네 배 이상 — 그보다 짧으면 획이 아니라 점이다 (결정 058 ④). */
const MIN_IDENTITY_LENGTH = 4 * IDENTITY_WIDTH

/** 획 사이는 자기 굵기 이상 — 그보다 가까우면 한 덩어리로 뭉쳐 보인다 (결정 058 ③). */
const MIN_STROKE_GAP = IDENTITY_WIDTH

/**
 * 정체성 획 끝이 경계에서 떨어져 있어야 하는 거리.
 *
 * 경계는 50 굵기라 중심선에서 25가 잉크다. 거기에 정체성 획의 반폭 15를 더한 40이
 * “닿는다”의 물리적 경계선이고, 여유 5를 얹어 45로 잡는다. 이 거리가 지켜지면 획의
 * 그 끝은 경계에 **닿지 않은 것**이고, 따라서 경계와 함께 칸을 닫을 수 없다 (R7).
 */
const CLEAR_OF_BOUNDARY = 45

const CASES: ReadonlyArray<{
  readonly species: DinosaurSpecies
  readonly name: string
  /** §8.6 — 프테라노돈만 폭으로 무대를 채운다. */
  readonly fills: 'height' | 'width'
}> = [
  { species: 'stegosaurus', name: '스테고사우루스', fills: 'height' },
  { species: 'pteranodon', name: '프테라노돈', fills: 'width' },
  { species: 'triceratops', name: '트리케라톱스', fills: 'height' },
]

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
})

describe.each(CASES)('$name silhouette art', ({ species, fills }) => {
  const art = DINOSAUR_SPECIES[species]
  const polygon = closedPolygon(art.silhouette)
  const identityStrokes = art.outlines.slice(1)

  itKeepsTheSilhouetteContract(art, 'dinosaur')

  it('fills the stage (R5 · §8.6)', () => {
    const box = boundingBox(polygon)

    expect(polygonArea(polygon)).toBeGreaterThanOrEqual(
      0.22 * STAGE_VIEWBOX.width * STAGE_VIEWBOX.height,
    )
    if (fills === 'width') {
      expect(box.width).toBeGreaterThanOrEqual(0.6 * STAGE_VIEWBOX.width)
    } else {
      expect(box.height).toBeGreaterThanOrEqual(0.6 * STAGE_VIEWBOX.height)
    }
  })

  it('keeps the brush able to reach every part (R6)', () => {
    expect(narrowestWaist(polygon)).toBeGreaterThanOrEqual(MIN_WAIST)
  })

  it('starts the reveal on the boundary — outlines[0] = 실루엣 경계', () => {
    expect(art.outlines[0]).toBe(art.silhouette)
  })

  it('keeps identity strokes to six at most (결정 058 ①)', () => {
    const strokes = identityStrokes.flatMap((outline) => subpathsOf(outline))
    expect(strokes.length).toBeGreaterThan(0)
    expect(strokes.length).toBeLessThanOrEqual(6)
  })

  it('draws identity strokes long enough to read as strokes (결정 058 ④)', () => {
    for (const outline of identityStrokes) {
      for (const stroke of subpathsOf(outline)) {
        expect(pathLength(stroke)).toBeGreaterThanOrEqual(MIN_IDENTITY_LENGTH)
      }
    }
  })

  it('keeps identity strokes apart from each other (결정 058 ③)', () => {
    const strokes = identityStrokes
      .flatMap((outline) => subpathsOf(outline))
      .map((stroke) => polylineOf(stroke))

    for (let i = 0; i < strokes.length; i += 1) {
      for (let j = i + 1; j < strokes.length; j += 1) {
        expect(gapBetween(strokes[i], strokes[j])).toBeGreaterThanOrEqual(MIN_STROKE_GAP)
      }
    }
  })

  it('never closes a cell with an identity stroke (R7 · 결정 058 ⑤)', () => {
    for (const outline of identityStrokes) {
      for (const stroke of subpathsOf(outline)) {
        const points = samplePath(stroke)
        const head = points[0]
        const tail = points[points.length - 1]

        // 스스로 닫히지 않는다 — 고리 눈도 아래가 트여 있다.
        expect(Math.hypot(tail.x - head.x, tail.y - head.y)).toBeGreaterThan(IDENTITY_WIDTH)
        // 경계와 함께 닫지도 않는다 — 적어도 한쪽 끝은 경계에서 떠 있다.
        const clearances = [head, tail].map((end) => distanceToPolyline(end, polygon))
        expect(Math.max(...clearances)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
      }
    }
  })
})

describe('트리케라톱스 프릴 곡선 (§8.6)', () => {
  const art = DINOSAUR_SPECIES.triceratops
  const polygon = closedPolygon(art.silhouette)
  const frill = art.outlines[art.outlines.length - 1]

  it('floats both ends clear of the boundary — 프릴이 닫힌 칸이 되지 않는다', () => {
    const points = samplePath(frill)
    const ends = [points[0], points[points.length - 1]]

    for (const end of ends) {
      expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
    }
  })
})
