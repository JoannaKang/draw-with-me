import { describe, expect, it } from 'vitest'

import {
  boundingBox,
  closedPolygon,
  crossingsAt,
  gapBetween,
  isInside,
  narrowestWaist,
  pathLength,
  polygonArea,
  polylineOf,
  strokeXAt,
  subpathsOf,
  widthAt,
} from './geometry'
import { SILHOUETTES } from '..'
import { IDENTITY_WIDTH } from '@/lib/subjects/silhouette'
import { distanceToPolyline, samplePath, type StagePoint } from '@/lib/tracing/centreline'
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
  /* 고양이는 그림체 전환 파일럿에서 다시 그려지며 이 자에 합류했다 (결정 067). */
  { theme: 'cat', name: '고양이' },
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

/**
 * 정면 도안의 가운데 선 — 무대 폭의 절반 (결정 067).
 *
 * 카와이 문법은 정면 얼굴이고, 정면은 좌우가 맞는다는 뜻이다. 그 대칭은 눈으로 보면
 * 금방 알지만 자산을 손보는 사이에 조용히 깨지는 종류라(한쪽 귀만 옮기면 그렇게 된다)
 * 자로 재 둔다.
 */
const MIDLINE = STAGE_VIEWBOX.width / 2

/** 거울 대칭의 허용 오차 — 등고선에서 뽑은 좌표라 완전한 0은 나오지 않는다. */
const MIRROR_SLACK = 8

/** 크레용 자국 한 폭 (1.6 W) — 붓이 한 번에 지나갈 수 있는 폭 (`cat.ts` 옛 꼬리와 같은 자). */
const MARK_WIDTH = 1.6 * GUIDE_WIDTH

const itFacesTheFront = (polygon: readonly StagePoint[]) => {
  it('faces the front — 좌우가 거울처럼 맞는다 (결정 067)', () => {
    for (let y = 100; y <= 900; y += 50) {
      const crossings = crossingsAt(polygon, y)
      if (crossings.length < 2) continue

      const middle = (crossings[0] + crossings[crossings.length - 1]) / 2
      expect(Math.abs(middle - MIDLINE)).toBeLessThanOrEqual(MIRROR_SLACK)
    }
  })
}

/**
 * 코끼리 — 카와이 정면 (그림체 전환 파일럿 · 결정 067).
 *
 * 옆모습 사실형을 버리고 **정면 얼굴 · 큰 머리 · 둥근 덩어리 · 까만 점 눈**으로 다시
 * 그렸다. 식별자는 그대로 둘이다 — 좌우로 크게 벌어진 귀와 얼굴 가운데로 늘어진 코.
 * 다만 지는 쪽이 바뀌었다: 옆모습에서는 코가 실루엣 돌기였지만, 정면에서 늘어진 코는
 * 몸 앞에 겹치므로 경계가 될 수 없다. 그래서 **귀는 실루엣이, 코는 획 둘이** 진다.
 */
describe('코끼리 — 카와이 정면 (§10.2 R1 · 결정 067)', () => {
  const art = SILHOUETTES.elephant
  const polygon = closedPolygon(art.silhouette)
  /** 파일이 적어 둔 순서 그대로 — 귀 둘 · 코 모서리 둘 · 코 주름 둘 · 웃음. */
  const [, earLeft, earRight, trunkLeft, trunkRight, ringUpper, ringLower, smile] =
    art.outlines
  const eyes = art.dots ?? []

  itFacesTheFront(polygon)

  /**
   * **귀가 실루엣을 진다** — 이마 높이에서 경계가 여섯 번 갈린다.
   *
   * 여섯은 머리 하나와 그 양옆에 떨어져 선 귀 둘이라는 뜻이다. 귀를 머리에 묻어 두면
   * 이 수가 둘로 떨어지고, 그 순간 코끼리는 얼굴만 큰 어떤 동물이 된다.
   */
  it('stands two big ears out to the sides (R1)', () => {
    expect(crossingsAt(polygon, 100)).toHaveLength(6)

    /* 귀 선은 무대를 가로지르고, 몸은 그 절반도 안 된다 — 머리가 지배한다. */
    expect(widthAt(polygon, 355)).toBeGreaterThanOrEqual(1350)
    expect(widthAt(polygon, 800)).toBeLessThanOrEqual(0.5 * widthAt(polygon, 355))
  })

  it('floats both ear rims clear of the boundary at both ends — 강아지 귀와 같은 처방', () => {
    for (const stroke of [earLeft, earRight]) {
      const points = samplePath(stroke)

      for (const end of [points[0], points[points.length - 1]]) {
        expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
      }
    }
  })

  /**
   * **코는 획 둘이 나란히 내려오는 것으로 선다** (R1 · R7).
   *
   * 두 모서리 사이가 벌어져 있어야 코가 관이지 금이 아니다. 문턱은 **크레용 자국
   * 한 폭**(1.6 W = 160)이다 — 아이가 코 안을 한 번에 지나갈 수 있는 폭이라는 뜻이고,
   * `cat.ts`의 옛 꼬리가 굵기를 정할 때 쓴 것과 같은 자다. 그리고 **아래가 트여 있다**:
   * 두 끝이 서로 멀고 경계에서도 떠 있으면 이 획들은 어떤 칸도 닫지 못한다 (결정 058 ⑤).
   */
  it('hangs the trunk down the face as two open edges (R1 · R7)', () => {
    for (const y of [540, 600, 660, 720]) {
      expect(strokeXAt(trunkRight, y) - strokeXAt(trunkLeft, y)).toBeGreaterThanOrEqual(
        MARK_WIDTH,
      )
    }

    const ends = [trunkLeft, trunkRight].map((stroke) => {
      const points = samplePath(stroke)
      return points[points.length - 1]
    })
    expect(Math.hypot(ends[1].x - ends[0].x, ends[1].y - ends[0].y)).toBeGreaterThanOrEqual(
      MARK_WIDTH,
    )
    for (const end of ends) {
      expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
    }
  })

  /** 코 주름은 둘 — 코 안에서만, 두 모서리를 넘지 않고 (결정 058 ② · ③). */
  it('rings the trunk between its two edges (결정 058 ②)', () => {
    for (const ring of [ringUpper, ringLower]) {
      for (const point of samplePath(ring)) {
        expect(point.x).toBeGreaterThan(strokeXAt(trunkLeft, point.y))
        expect(point.x).toBeLessThan(strokeXAt(trunkRight, point.y))
      }
    }
  })

  /**
   * **웃음은 코 아래에 있다** (R10 · 카와이 문법).
   *
   * 정면 코는 얼굴 가운데를 차지하므로 입이 설 자리는 그 아래뿐이다. 가운데가 양끝보다
   * 내려와 있으면 웃는 호이고, 그것이 이 도안이 지을 수 있는 유일한 표정이다 —
   * 이빨도 으르렁도 없다.
   */
  it('smiles under the trunk (R10)', () => {
    const points = samplePath(smile)
    const middle = points[Math.floor(points.length / 2)]

    expect(middle.y).toBeGreaterThan(points[0].y)
    expect(middle.y).toBeGreaterThan(points[points.length - 1].y)

    for (const trunk of [trunkLeft, trunkRight]) {
      const trunkPoints = samplePath(trunk)
      expect(points[0].y).toBeGreaterThan(trunkPoints[trunkPoints.length - 1].y)
    }
  })

  /**
   * **까만 점 눈 둘 — 얼굴 아래쪽에 낮게, 넓게 벌려서** (결정 067).
   *
   * 낮게가 카와이 비율의 핵심이다: 같은 얼굴에 눈을 위로 올리면 어른 동물이 되고
   * 내리면 아기가 된다. 머리는 40..680에 걸쳐 있으므로 그 아래 절반이 360 밑이고,
   * 코 뿌리(512)보다는 위여야 눈이 코에 붙지 않는다.
   */
  it('sets two filled dots low on the face, wide apart (결정 067)', () => {
    expect(eyes).toHaveLength(2)

    const [left, right] = eyes
    expect(left.r).toBe(right.r)
    expect(left.cy).toBe(right.cy)
    expect(Math.abs((left.cx + right.cx) / 2 - MIDLINE)).toBeLessThanOrEqual(1)
    expect(right.cx - left.cx).toBeGreaterThanOrEqual(5 * left.r)

    expect(left.cy).toBeGreaterThan(360)
    expect(left.cy).toBeLessThan(512)
  })

  it('keeps every identity stroke inside the shape — 획이 실루엣 밖으로 새지 않는다', () => {
    for (const outline of art.outlines.slice(1)) {
      for (const point of samplePath(outline)) {
        expect(isInside(point, polygon)).toBe(true)
      }
    }
  })
})

/**
 * 고양이 — 카와이 정면 (그림체 전환 파일럿 · 결정 067).
 *
 * 옆모습에서 알아보임을 지던 둘은 **선 꼬리와 뾰족한 두 귀**였다. 정면에서는 꼬리가
 * 몸 뒤로 숨으므로 그 자리를 **수염**이 잇는다 — 세모 귀 둘이 실루엣을, 좌우 셋씩의
 * 수염이 얼굴을 진다. 꼬리는 두지 않았다: 정면 몸통 옆에 붙는 굵은 꼬리는 다섯 번째
 * 다리로 읽혔고, `dog.ts`가 같은 함정에서 꼬리를 포기한 것과 같은 판단이다.
 */
describe('고양이 — 카와이 정면 (§10.2 R1 · 결정 067)', () => {
  const art = SILHOUETTES.cat
  const polygon = closedPolygon(art.silhouette)
  const [, smile, ...whiskers] = art.outlines
  const dots = art.dots ?? []

  itFacesTheFront(polygon)

  /**
   * **세모 귀 둘이 골을 사이에 두고 선다** (R1).
   *
   * 귀 높이에서 경계가 네 번 갈리고 그 아래에서 두 번 갈리면, 위에서 갈라져 있던 둘이
   * 아래에서 한 머리로 모인다는 뜻이다 — 그것이 곧 “머리에 난 귀 둘”이다. 골이 얕아
   * 귀가 모서리로만 남으면 넷이 둘로 떨어진다.
   */
  it('points two triangle ears up (R1)', () => {
    expect(crossingsAt(polygon, 100)).toHaveLength(4)
    expect(crossingsAt(polygon, 200)).toHaveLength(2)
  })

  /**
   * **수염은 좌우 셋씩** (결정 058 ② — 한 종류 셋의 상한은 한쪽에 건다).
   *
   * 정면 얼굴에서 한쪽만 난 수염은 수염이 아니라 긁힌 자국이다. 셋 상한은 “한 뭉치가
   * 몇 갈래로 보이는가”의 규칙이므로 왼쪽 뭉치와 오른쪽 뭉치에 각각 걸린다.
   */
  it('runs three whiskers out each side (결정 058 ②)', () => {
    expect(whiskers).toHaveLength(6)

    const left = whiskers.filter((whisker) => samplePath(whisker)[0].x < MIDLINE)
    expect(left).toHaveLength(3)
    expect(whiskers.length - left.length).toBe(3)
  })

  it('runs each whisker from the cheek out past the face — 밖은 물러난 배경 위다 (결정 061)', () => {
    for (const whisker of whiskers) {
      const points = samplePath(whisker)
      expect(isInside(points[0], polygon)).toBe(true)
      expect(isInside(points[points.length - 1], polygon)).toBe(false)
    }
  })

  it('smiles once, on the midline (R10)', () => {
    const points = samplePath(smile)
    const middle = points[Math.floor(points.length / 2)]

    expect(Math.abs(middle.x - MIDLINE)).toBeLessThanOrEqual(MIRROR_SLACK)
    expect(middle.y).toBeGreaterThan(points[0].y)
    expect(middle.y).toBeGreaterThan(points[points.length - 1].y)
  })

  /**
   * **눈 둘과 그보다 작은 코 하나** (결정 067).
   *
   * 셋 다 채운 점이지만 눈과 코를 가르는 것은 크기와 자리다: 코는 가운데 선 위에서
   * 눈보다 작고 눈보다 아래에 있으며 웃음보다 위에 있다. 셋이 같은 크기가 되는 순간
   * 얼굴에 눈이 셋 달린다.
   */
  it('sets two eyes low and wide, and a smaller nose between them (결정 067)', () => {
    expect(dots).toHaveLength(3)

    const [left, right, nose] = dots
    expect(left.r).toBe(right.r)
    expect(left.cy).toBe(right.cy)
    expect(Math.abs((left.cx + right.cx) / 2 - MIDLINE)).toBeLessThanOrEqual(1)
    expect(right.cx - left.cx).toBeGreaterThanOrEqual(4 * left.r)
    expect(left.cy).toBeGreaterThan(430)

    expect(nose.cx).toBe(MIDLINE)
    expect(nose.r).toBeLessThan(left.r)
    expect(nose.cy).toBeGreaterThan(left.cy)
    expect(nose.cy).toBeLessThan(samplePath(smile)[0].y)
  })
})
