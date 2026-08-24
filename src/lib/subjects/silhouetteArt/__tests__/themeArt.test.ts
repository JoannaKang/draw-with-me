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

/**
 * 정체성 획은 열둘을 넘기지 않는다 (결정 058 ① · 상한 완화 라운드).
 *
 * 여섯은 따라 그리기 계약이 스크래치 모드에 남긴 값이었다. 이 획들은 드러날 때 앱이
 * 긋는 것이라 아이 손의 부담과 무관하고, 상한에 남은 역할은 과자극 방지뿐이다.
 */
const MAX_IDENTITY_STROKES = 12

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
  { theme: 'elephant', name: '코끼리' },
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

  it('keeps identity strokes to twelve at most (결정 058 ①)', () => {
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

describe('코끼리의 코와 귀 (§10.2 R1 · 아홉 번째 테마)', () => {
  const art = SILHOUETTES.elephant
  const polygon = closedPolygon(art.silhouette)
  /** 파일이 적어 둔 순서 그대로 — 귀 둘 · 눈 · 웃음 · 코 주름 셋 · 발톱 둘. */
  const [, earFront, earRim, , , ...trunkAndFeet] = art.outlines
  const trunkRings = trunkAndFeet.slice(0, 3)
  const toes = trunkAndFeet.slice(3)

  it('floats both ear strokes clear of the boundary at both ends — 강아지 귀와 같은 처방', () => {
    for (const stroke of [earFront, earRim]) {
      const points = samplePath(stroke)

      for (const end of [points[0], points[points.length - 1]]) {
        expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
      }
    }
  })

  /**
   * **귀 테두리는 두 줄이라 귀가 된다** (참고 도안의 귀 안쪽 이중 곡선).
   *
   * 한 줄뿐인 호는 얼굴을 가르는 금이지 귀가 아니다. 두 줄이 나란히 가야 사이의 띠가
   * 부채꼴로 읽힌다 — 그래서 간격에 위아래가 다 있다: 굵기(30)보다 가까우면 한 줄로
   * 뭉치고, 네 굵기(120)보다 멀면 서로 남남인 두 호가 된다.
   */
  it('draws the ear as a double rim — 두 호가 나란히 가야 부채꼴이 선다', () => {
    const gap = gapBetween(polylineOf(earFront), polylineOf(earRim))

    expect(gap).toBeGreaterThanOrEqual(MIN_STROKE_GAP)
    expect(gap).toBeLessThanOrEqual(4 * IDENTITY_WIDTH)
  })

  /** 코 주름은 셋까지 — 한 종류 반복의 상한이 그대로다 (결정 058 ②). */
  it('rings the trunk three times at most (결정 058 ②)', () => {
    expect(trunkRings).toHaveLength(3)

    for (const ring of trunkRings) {
      for (const point of samplePath(ring)) {
        expect(point.x).toBeGreaterThan(1490)
        expect(point.y).toBeGreaterThan(540)
      }
    }
  })

  /**
   * **발톱은 발 안에서 완전히 떠 있다** (R7 · R10).
   *
   * 발가락을 경계에 닿는 호로 그으면 발바닥과 함께 칸이 닫히고, 뾰족하게 그으면 R10이
   * 금지한 발톱이 된다. 그래서 둥근 아치를 발 안쪽에 띄운다 — 전 구간이 경계에서
   * `CLEAR_OF_BOUNDARY`만큼 떨어져 있으면 어느 쪽으로도 넘어가지 않는다.
   */
  it('floats a rounded toe arch inside each foot (R7 · R10)', () => {
    expect(toes).toHaveLength(2)

    for (const toe of toes) {
      const points = samplePath(toe)
      expect(points.length).toBeGreaterThan(1)

      for (const point of points) {
        expect(isInside(point, polygon)).toBe(true)
        expect(distanceToPolyline(point, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
        // 다리 아래쪽 — 배(y≈620)보다 밑이라야 발이다.
        expect(point.y).toBeGreaterThan(700)
      }
    }
  })

  it('keeps every identity stroke inside the shape — 획이 실루엣 밖으로 새지 않는다', () => {
    for (const outline of art.outlines.slice(1)) {
      for (const point of samplePath(outline)) {
        expect(isInside(point, polygon)).toBe(true)
      }
    }
  })

  /**
   * **코는 전 구간이 붓 두 폭이다** (R6 · 아트 브리프).
   *
   * 잘록 자(`narrowestWaist`)는 가장자리 560 이내에 갇힌 가느다람을 보지 않으므로
   * (끝 마감분 예외), 코처럼 몸통에서 뻗어 나온 긴 돌기의 밑동만 재고 끝 쪽은 놓친다.
   * 코가 이 도안의 R1 식별자인 이상 그 폭은 따로 잰다 — 얇아지는 순간 코끼리가 아니라
   * 뿔 달린 덩어리가 된다.
   */
  it('keeps the trunk two brush-widths wide down its length (R6)', () => {
    /* 코 구간을 가로지르는 높이들 — 입에서 갈라진 뒤부터 마감 캡 위까지. */
    for (const y of [560, 620, 680, 740]) {
      /* 그 높이의 오른쪽 끝 두 교점이 코의 양 모서리다 — 코가 이 도안의 최전방이다. */
      const crossings = polygon
        .map((point, index) => [point, polygon[(index + 1) % polygon.length]] as const)
        .filter(([a, b]) => (a.y > y) !== (b.y > y))
        .map(([a, b]) => a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y))
        .sort((one, other) => one - other)
        .slice(-2)

      expect(crossings).toHaveLength(2)
      expect(crossings[1] - crossings[0]).toBeGreaterThanOrEqual(MIN_WAIST)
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

  it('keeps the whole face within the identity-stroke cap (결정 058 ①)', () => {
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
