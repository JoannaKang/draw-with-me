import { describe, expect, it } from 'vitest'

import {
  boundingBox,
  closedPolygon,
  gapBetween,
  isInside,
  narrowestWaist,
  pathLength,
  polygonArea,
  polylineOf,
  subpathsOf,
} from './geometry'
import { SILHOUETTES } from '..'
import { IDENTITY_WIDTH } from '@/lib/subjects/silhouette'
import { distanceToPolyline, samplePath } from '@/lib/tracing/centreline'
import { GUIDE_WIDTH, STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { ThemeSlug } from '@/lib/subjects/themes'

/**
 * 실작 교체 다섯의 자산 계약 (scratch-loop §10.2 R5·R6·R7 · 결정 063).
 *
 * 결정 055가 “임시 5종의 R5·R6 기하 테스트는 실작 교체 라운드에서 붙인다”고 미뤄 둔
 * 그것이다. 자는 공룡 종 셋에 쓴 것과 같다(`dinosaurSpecies.test.ts`) — A4가 사람에게
 * 맡긴 R1(알아보임)·R2(자세)·R10(안전)은 `/dev/art/silhouette`에서 눈으로 보고, 여기서는
 * **화면이 없으면 깨지는 치수**만 붙든다.
 *
 * 여덟 공통의 “닫혔는가 · 무대 위인가 · 경계에서 시작하는가”는 `silhouetteArt.test.ts`가
 * 이미 여덟 전부에 걸고 있으므로 여기서 되풀이하지 않는다.
 */

/** 붓 굵기 1.6 W가 지나가려면 내부가 2 W여야 한다 (R6). W는 좌표 단위 그대로다. */
const MIN_WAIST = 2 * GUIDE_WIDTH

/** 정체성 획은 자기 굵기의 네 배 이상 — 그보다 짧으면 획이 아니라 점이다 (결정 058 ④). */
const MIN_IDENTITY_LENGTH = 4 * IDENTITY_WIDTH

/** 획 사이는 자기 굵기 이상 — 그보다 가까우면 한 덩어리로 뭉쳐 보인다 (결정 058 ③). */
const MIN_STROKE_GAP = IDENTITY_WIDTH

/** 정체성 획은 여섯을 넘기지 않는다 (결정 058 ①). */
const MAX_IDENTITY_STROKES = 6

/**
 * 정체성 획 끝이 경계에서 떨어져 있어야 하는 거리 (dinosaurSpecies.test.ts와 같은 값).
 *
 * 경계는 50 굵기라 중심선에서 25가 잉크고, 정체성 획의 반폭 15를 더한 40이 “닿는다”의
 * 물리적 경계선이다. 여유 5를 얹어 45. 이 거리가 지켜지면 그 끝은 경계와 함께 칸을
 * 닫을 수 없다 (R7).
 */
const CLEAR_OF_BOUNDARY = 45

const CASES: ReadonlyArray<{ readonly theme: ThemeSlug; readonly name: string }> = [
  { theme: 'flower', name: '꽃' },
  { theme: 'fish', name: '물고기' },
  { theme: 'dog', name: '강아지' },
  { theme: 'apple', name: '사과' },
  { theme: 'butterfly', name: '나비' },
]

describe.each(CASES)('$name silhouette art', ({ theme }) => {
  const art = SILHOUETTES[theme]
  const polygon = closedPolygon(art.silhouette)
  const identityStrokes = art.outlines.slice(1)

  it('fills the stage (R5)', () => {
    const box = boundingBox(polygon)

    expect(polygonArea(polygon)).toBeGreaterThanOrEqual(
      0.22 * STAGE_VIEWBOX.width * STAGE_VIEWBOX.height,
    )
    expect(box.height).toBeGreaterThanOrEqual(0.6 * STAGE_VIEWBOX.height)
  })

  it('keeps the brush able to reach every part (R6)', () => {
    expect(narrowestWaist(polygon)).toBeGreaterThanOrEqual(MIN_WAIST)
  })

  it('keeps identity strokes to six at most (결정 058 ①)', () => {
    const strokes = identityStrokes.flatMap((outline) => subpathsOf(outline))
    expect(strokes.length).toBeGreaterThan(0)
    expect(strokes.length).toBeLessThanOrEqual(MAX_IDENTITY_STROKES)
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

        // 스스로 닫히지 않는다 — 고리 눈·가운데 고리도 한쪽이 트여 있다.
        expect(Math.hypot(tail.x - head.x, tail.y - head.y)).toBeGreaterThan(IDENTITY_WIDTH)
        // 경계와 함께 닫지도 않는다 — 적어도 한쪽 끝은 경계에서 떠 있다.
        const clearances = [head, tail].map((end) => distanceToPolyline(end, polygon))
        expect(Math.max(...clearances)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
      }
    }
  })
})

describe('강아지의 귀 곡선 (§10.2 R1 · 결정 061 선례)', () => {
  const art = SILHOUETTES.dog
  const polygon = closedPolygon(art.silhouette)
  const ear = art.outlines[1]

  it('floats both ends clear of the boundary — 귀가 닫힌 칸이 되지 않는다', () => {
    const points = samplePath(ear)

    for (const end of [points[0], points[points.length - 1]]) {
      expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
    }
  })

  it('stays inside the head — 획이 실루엣 밖으로 새지 않는다', () => {
    for (const point of samplePath(ear)) {
      expect(isInside(point, polygon)).toBe(true)
    }
  })
})

describe('나비의 더듬이 (§10.2 R1)', () => {
  const art = SILHOUETTES.butterfly
  const polygon = closedPolygon(art.silhouette)

  it('leaves the body and reaches open paper — 실루엣의 얇은 돌기가 아니다', () => {
    for (const antenna of [art.outlines[1], art.outlines[2]]) {
      const points = samplePath(antenna)
      expect(isInside(points[0], polygon)).toBe(true)
      expect(isInside(points[points.length - 1], polygon)).toBe(false)
    }
  })
})

describe('고양이 수염 (결정 058 · 061)', () => {
  const art = SILHOUETTES.cat
  const polygon = closedPolygon(art.silhouette)
  /** 눈 하나 뒤에 붙은 셋. 눈(점 디테일)은 결정 058이 아트 라운드로 미뤄 둔 항목이다. */
  const whiskers = art.outlines.slice(2)

  it('adds exactly three — 장식 한 종류는 세 개까지 (결정 058 ②)', () => {
    expect(whiskers).toHaveLength(3)
  })

  it('keeps the whole face within six identity strokes (결정 058 ①)', () => {
    expect(art.outlines.slice(1)).toHaveLength(4)
    expect(art.outlines.slice(1).length).toBeLessThanOrEqual(MAX_IDENTITY_STROKES)
  })

  it('draws each whisker long enough to read as a stroke (결정 058 ④)', () => {
    for (const whisker of whiskers) {
      expect(pathLength(whisker)).toBeGreaterThanOrEqual(MIN_IDENTITY_LENGTH)
    }
  })

  it('keeps the three apart from each other (결정 058 ③)', () => {
    const lines = whiskers.map((whisker) => polylineOf(whisker))

    for (let i = 0; i < lines.length; i += 1) {
      for (let j = i + 1; j < lines.length; j += 1) {
        expect(gapBetween(lines[i], lines[j])).toBeGreaterThanOrEqual(MIN_STROKE_GAP)
      }
    }
  })

  it('runs from the muzzle out past the face — 밖은 물러난 배경 위다 (결정 061)', () => {
    for (const whisker of whiskers) {
      const points = samplePath(whisker)
      expect(isInside(points[0], polygon)).toBe(true)
      expect(isInside(points[points.length - 1], polygon)).toBe(false)
    }
  })
})
