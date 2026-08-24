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
  subpathsOf,
  topAt,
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
  /**
   * 공룡·자동차는 이 자를 지나지 않고 있었다 — 결정 055가 실작 셋으로 남겨 둔 자산이라
   * "실작 교체 라운드에서 붙인다"의 대상이 아니었기 때문이다. 그림체 일괄 전환에서 둘 다
   * 다시 그려지므로 여기서 합류시킨다 (결정 067).
   */
  { theme: 'dinosaur', name: '브라키오사우루스' },
  { theme: 'car', name: '자동차' },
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

/**
 * 코끼리 — **전신형 카와이** (그림체 전환 파일럿 2차 · 결정 067).
 *
 * 파일럿에서 갈라진 두 문법 중 이쪽이다 (`elephant.ts` 머리 주석):
 *
 *   **얼굴형** — 고양이처럼 정면 얼굴에 작은 몸. 좌우 대칭이 규칙이 된다.
 *   **전신형** — 코끼리·공룡처럼 몸 전체가 나와야 하는 소재. **옆모습이되 카와이
 *                비율**이고, 대칭은 규칙이 아니다 — 대신 옆에서 본 윤곽이 규칙을 진다.
 *
 * 그래서 이 도안에는 정면 대칭 검사가 걸리지 않는다. 대신 옆모습이 지켜야 할 것들을
 * 잰다: 오른쪽을 보는가(R2), 머리가 몸만큼 큰가, 코가 실루엣 돌기로 굵게 나왔는가,
 * 그 코가 다리로 읽히지 않는가, 그리고 아래가 뭉툭한 혹 둘로 끝나는가.
 */
describe('코끼리 — 전신형 카와이 옆모습 (§10.2 R1 · R2 · 결정 067)', () => {
  const art = SILHOUETTES.elephant
  const polygon = closedPolygon(art.silhouette)
  const box = boundingBox(polygon)
  /** 파일이 적어 둔 순서 그대로 — 귀 테두리 · 코 주름 둘. */
  const [, earRim, ringUpper, ringLower] = art.outlines
  const eye = (art.dots ?? [])[0]

  /**
   * **오른쪽을 본다** (R2 — 다른 동물들과 같은 방향).
   *
   * 옆모습 도안에서 방향은 자세의 문제가 아니라 **판의 문제**다: 한 마리만 반대로 서
   * 있으면 도안 판에서 그 한 장이 어긋나 보인다. 눈이 오른쪽 절반에 있고, 형상의 가장
   * 앞선 자리(코 끝)가 눈보다 더 오른쪽이면 이 그림은 오른쪽을 보고 있다.
   */
  it('faces right (R2)', () => {
    expect(eye.cx).toBeGreaterThan((box.minX + box.maxX) / 2)

    const front = polygon.reduce((one, other) => (other.x > one.x ? other : one))
    expect(front.x).toBeGreaterThan(eye.cx)
    /* 그 앞선 자리는 코다 — 눈보다 아래에 있다 (이마가 아니라). */
    expect(front.y).toBeGreaterThan(eye.cy)
  })

  /**
   * **머리가 몸을 지배한다** — 1차 실작과의 차이는 자세가 아니라 비율이다 (카와이 문법).
   *
   * 옆모습에서 그 비율은 **등선**으로 나타난다: 사실형 코끼리의 머리는 등선 아래에
   * 얹히지만, 카와이의 머리는 등선 위로 한 단 솟는다. 두께로 재지 않는 이유는 아래를
   * 지나는 다리가 섞여 들어와 자가 흐려지기 때문이다 (`topAt` 주석).
   *
   * 그리고 형상의 가장 높은 자리는 머리 쪽이다 — 등에 혹이 선 짐승이 되지 않는다.
   */
  it('lifts the head above the back — 머리가 몸을 지배한다 (카와이 비율)', () => {
    const back = box.minX + 0.2 * (box.maxX - box.minX)
    expect(topAt(polygon, eye.cx)).toBeLessThan(topAt(polygon, back) - 100)

    const crown = polygon.reduce((one, other) => (other.y < one.y ? other : one))
    expect(crown.x).toBeGreaterThan(box.minX + 0.35 * (box.maxX - box.minX))
  })

  /**
   * **코는 실루엣이 진다** — 얼굴에서 나와 아래로 굽는 굵은 돌기 (R1 · R6).
   *
   * 획으로 그으면 몸통 위의 무늬가 되지 코가 되지 않는다는 1차 실작의 판단을 그대로
   * 잇는다. 굵기도 그때와 같은 자다: 잘록 자(`narrowestWaist`)는 가장자리에 갇힌
   * 가느다람을 보지 않으므로, 코처럼 뻗어 나온 돌기의 폭은 따로 잰다 — 얇아지는 순간
   * 코끼리가 아니라 뿔 달린 덩어리가 된다.
   */
  it('keeps the trunk two brush-widths wide down its length (R6)', () => {
    for (const y of [680, 720, 760, 800]) {
      const crossings = crossingsAt(polygon, y).slice(-2)

      expect(crossings).toHaveLength(2)
      expect(crossings[1] - crossings[0]).toBeGreaterThanOrEqual(MIN_WAIST)
    }
  })

  /**
   * **코는 다리가 아니다** — 발보다 위에서 끝난다 (R1).
   *
   * 곧게 늘어뜨려 땅까지 닿는 코는 앞다리로 읽힌다(1차 실작이 초안 여섯에서 겪은 것).
   * 발 높이에서 경계가 넷으로만 갈리면 그 높이에 남은 덩어리는 발 둘뿐이라는 뜻이고,
   * 그보다 위에서 여섯으로 갈리면 거기에는 발 둘과 코가 함께 있다는 뜻이다.
   */
  it('lifts the trunk clear of the feet, and stands on two stubby ones (R1)', () => {
    expect(crossingsAt(polygon, 800)).toHaveLength(6)
    expect(crossingsAt(polygon, 870)).toHaveLength(4)
  })

  it('floats the ear rim clear of the boundary at both ends — 강아지 귀와 같은 처방', () => {
    const points = samplePath(earRim)

    for (const end of [points[0], points[points.length - 1]]) {
      expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
    }
  })

  /** 코 주름은 코 위에만 — 얼굴 앞·눈 아래 (결정 058 ②). */
  it('rings the trunk twice, in front of and below the eye (결정 058 ②)', () => {
    for (const ring of [ringUpper, ringLower]) {
      for (const point of samplePath(ring)) {
        expect(point.x).toBeGreaterThan(eye.cx)
        expect(point.y).toBeGreaterThan(eye.cy)
      }
    }
  })

  /**
   * **채운 점 눈 하나, 크게** (결정 067 · 참고 도안의 카와이 공룡).
   *
   * 옆모습에서 보이는 눈은 하나다. 그 하나가 크고 까맣게 찍혀야 카와이가 되고, 30단위
   * 획으로 감은 고리로는 그 크기가 나오지 않는다 — 그것이 점 스키마가 생긴 이유다.
   * 볼 점(blush)은 넣지 않았다: 잉크는 한 색뿐이라 눈 옆의 까만 점이 홍조가 아니라
   * 콧구멍이나 점으로 읽힌다.
   */
  it('sets one big filled dot for the eye (결정 067)', () => {
    expect(art.dots).toHaveLength(1)
    expect(eye.r).toBeGreaterThanOrEqual(50)
    expect(eye.r).toBeLessThanOrEqual(60)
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
 * 브라키오사우루스 — 전신형 카와이 옆모습 (그림체 일괄 전환 · 결정 067).
 *
 * **긴 목이 이 도안의 전부다** (§8.6의 R1 검수 문장). 카와이 비율은 머리를 키우라고
 * 하는데, 목의 굵기가 붓 자(200)에 묶여 있는 이상 머리를 키울수록 목은 짧아 보인다 —
 * 그 둘이 맞부딪히는 자리가 이 도안이다. 답은 목을 **가늘게가 아니라 길게**: 굵기는
 * 200을 겨우 넘기는 곳에 두고, 몸에서 머리까지의 거리를 벌려 등선 위 250 넘게 솟게
 * 했다. 등에 능선 물결은 두지 않았다 — 같은 블록에서 골판(스테고)과 첫인상이 겹친다.
 */
describe('브라키오사우루스 — 전신형 카와이 옆모습 (§10.2 R1 · R2 · 결정 067)', () => {
  const art = SILHOUETTES.dinosaur
  const polygon = closedPolygon(art.silhouette)
  const box = boundingBox(polygon)
  const smile = art.outlines[1]
  const eye = (art.dots ?? [])[0]

  it('faces right (R2)', () => {
    expect(eye.cx).toBeGreaterThan((box.minX + box.maxX) / 2)

    const front = polygon.reduce((one, other) => (other.x > one.x ? other : one))
    expect(front.x).toBeGreaterThan(eye.cx)
    expect(front.y).toBeGreaterThan(eye.cy)
  })

  /**
   * **머리가 등선 위로 목 하나만큼 솟는다** (R1 — 긴 목).
   *
   * 코끼리에도 같은 자를 대지만(`elephant.ts`) 문턱이 다르다: 코끼리는 100, 여기는
   * 250이다. 그 차이가 곧 목이다 — 100이면 머리가 어깨 위에 얹힌 것이고, 250이면
   * 사이에 무언가가 있다는 뜻이다.
   */
  it('carries the head a neck above the back — 긴 목이 첫 신호다 (R1)', () => {
    const back = box.minX + 0.2 * (box.maxX - box.minX)
    expect(topAt(polygon, eye.cx)).toBeLessThan(topAt(polygon, back) - 250)

    const crown = polygon.reduce((one, other) => (other.y < one.y ? other : one))
    expect(crown.x).toBeGreaterThan(box.minX + 0.6 * (box.maxX - box.minX))
  })

  it('stands on two stubby humps (카와이 비율)', () => {
    expect(crossingsAt(polygon, 760)).toHaveLength(2)
    expect(crossingsAt(polygon, 870)).toHaveLength(4)
  })

  it('smiles small on the snout, in front of and below the eye (R10)', () => {
    const points = samplePath(smile)
    const middle = points[Math.floor(points.length / 2)]

    expect(middle.y).toBeGreaterThan(points[0].y)
    expect(middle.y).toBeGreaterThan(points[points.length - 1].y)
    for (const point of points) {
      expect(point.x).toBeGreaterThan(eye.cx)
      expect(point.y).toBeGreaterThan(eye.cy)
    }
  })

  it('sets one big filled dot for the eye (결정 067)', () => {
    expect(art.dots).toHaveLength(1)
    expect(eye.r).toBeGreaterThanOrEqual(50)
    expect(eye.r).toBeLessThanOrEqual(60)
  })
})

/**
 * 물고기 — 전신형 카와이 옆모습 (그림체 일괄 전환 · 결정 067).
 *
 * 1차 실작이 세운 셋(**갈라진 꼬리** · 눈 · 아가미)은 그대로 남고 비율만 바뀌었다:
 * 몸이 통통해지고, 지느러미가 뾰족한 봉우리에서 둥근 혹이 되고, 고리 눈이 채운 점
 * 하나가 됐다. 얼굴형이 아닌 이유는 명백하다 — 물고기 얼굴만 정면으로 그리면 그것이
 * 물고기인지 아무도 모른다.
 */
describe('물고기 — 전신형 카와이 옆모습 (§10.2 R1 · R2 · 결정 067)', () => {
  const art = SILHOUETTES.fish
  const polygon = closedPolygon(art.silhouette)
  const box = boundingBox(polygon)
  const [, gill, smile] = art.outlines
  const eye = (art.dots ?? [])[0]

  it('faces right (R2)', () => {
    expect(eye.cx).toBeGreaterThan((box.minX + box.maxX) / 2)

    const front = polygon.reduce((one, other) => (other.x > one.x ? other : one))
    expect(front.x).toBeGreaterThan(eye.cx)
  })

  /**
   * **꼬리가 뒤에서 갈라진다** (R1).
   *
   * 꼬리 높이에서 경계가 넷으로 갈리고 몸통 높이에서 둘로 갈리면, 뒤쪽 덩어리가 둘로
   * 나뉘어 있고 몸은 하나라는 뜻이다 — 그것이 부채꼴 꼬리다. 갈래가 붙으면 이 형상은
   * 꼬리 없는 알이 된다.
   */
  it('forks the tail behind a single body (R1)', () => {
    expect(crossingsAt(polygon, 300)).toHaveLength(4)
    expect(crossingsAt(polygon, 500)).toHaveLength(2)
  })

  it('lifts a round dorsal fin above the back', () => {
    const crown = polygon.reduce((one, other) => (other.y < one.y ? other : one))
    expect(crown.x).toBeLessThan(eye.cx)
    expect(crown.y).toBeLessThan(topAt(polygon, eye.cx) - 100)
  })

  it('runs the gill behind the eye — 머리와 몸통을 가르는 곡선이다 (R1)', () => {
    for (const point of samplePath(gill)) {
      expect(point.x).toBeLessThan(eye.cx)
    }
  })

  it('smiles small, below the eye (R10)', () => {
    const points = samplePath(smile)
    const middle = points[Math.floor(points.length / 2)]

    expect(middle.y).toBeGreaterThan(points[0].y)
    expect(middle.y).toBeGreaterThan(points[points.length - 1].y)
    for (const point of points) expect(point.y).toBeGreaterThan(eye.cy)
  })

  it('sets one big filled dot for the eye (결정 067)', () => {
    expect(art.dots).toHaveLength(1)
    expect(eye.r).toBeGreaterThanOrEqual(50)
    expect(eye.r).toBeLessThanOrEqual(60)
  })
})

/**
 * 자동차 — 카와이 옆모습, **앞유리에 얼굴** (그림체 일괄 전환 · 결정 067).
 *
 * 1차 실작이 R1을 지우던 셋 중 둘(부푼 바퀴 둘 · 솟은 캐빈)은 그대로다. 바뀐 것은
 * 셋째다: **창문 허리선이 얼굴로 교체됐다.** 그 선이 하던 일은 "여기가 캐빈이다"를
 * 말하는 것이었고, 앞유리에 찍힌 점 눈 둘과 그 아래 웃음은 같은 일을 더 분명하게
 * 한다 — 두 살은 물활론의 한복판에 있어서 얼굴 있는 차를 이상하게 여기지 않는다
 * (PRD 2장). 바퀴 축은 획이 아니라 점으로 갔다: 30굵기 고리는 지름 380짜리 바퀴
 * 안에서 갈고리로 읽혔다.
 */
describe('자동차 — 카와이 옆모습 · 앞유리의 얼굴 (§10.2 R1 · R3 · 결정 067)', () => {
  const art = SILHOUETTES.car
  const polygon = closedPolygon(art.silhouette)
  const box = boundingBox(polygon)
  const smile = art.outlines[1]
  const dots = art.dots ?? []
  const [leftEye, rightEye, rearHub, frontHub] = dots

  /** 그 높이에서 x를 품는 덩어리의 가운데 — 축이 바퀴 한가운데 있는지 재는 자. */
  const centreOfLumpAt = (x: number, y: number): number => {
    const crossings = crossingsAt(polygon, y)
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      if (x >= crossings[i] && x <= crossings[i + 1]) {
        return (crossings[i] + crossings[i + 1]) / 2
      }
    }
    return NaN
  }

  /**
   * **바퀴 둘은 실루엣이 진다** (R3 — 자동차의 정체성 부위는 바퀴다).
   *
   * 차체 높이에서 하나이던 덩어리가 바퀴 높이에서 둘로 갈린다. 갈리지 않으면 그것은
   * 바퀴가 아니라 차 밑에 붙은 받침이다.
   */
  it('rolls on two wheels the silhouette itself makes (R3)', () => {
    expect(crossingsAt(polygon, 600)).toHaveLength(2)
    expect(crossingsAt(polygon, 880)).toHaveLength(4)
  })

  it('raises the cabin above both boot and bonnet (R1)', () => {
    const crown = polygon.reduce((one, other) => (other.y < one.y ? other : one))
    const boot = box.minX + 0.2 * (box.maxX - box.minX)
    const bonnet = box.maxX - 0.2 * (box.maxX - box.minX)

    expect(crown.y).toBeLessThan(topAt(polygon, boot) - 80)
    expect(crown.y).toBeLessThan(topAt(polygon, bonnet) - 80)
  })

  /**
   * **점 넷 — 눈 둘과 바퀴 축 둘** (결정 067의 상한이 정확히 넷이다).
   *
   * 넷이 다 같은 까만 점이라 자리와 크기가 역할을 가른다: 눈은 위에서 나란히, 축은
   * 아래에서 각자의 바퀴 한가운데. 축이 바퀴 가운데를 벗어나면 굴러가는 바퀴가 아니라
   * 바퀴에 박힌 못이 된다.
   */
  it('sets two eyes in the windscreen and one hub in each wheel (결정 067)', () => {
    expect(dots).toHaveLength(4)

    expect(leftEye.r).toBe(rightEye.r)
    expect(leftEye.cy).toBe(rightEye.cy)
    expect(rightEye.cx).toBeGreaterThan(leftEye.cx)

    expect(rearHub.cy).toBe(frontHub.cy)
    expect(rearHub.cy).toBeGreaterThan(leftEye.cy + 300)
    expect(frontHub.cx).toBeGreaterThan(rearHub.cx)

    for (const hub of [rearHub, frontHub]) {
      expect(Math.abs(hub.cx - centreOfLumpAt(hub.cx, hub.cy))).toBeLessThanOrEqual(30)
    }
  })

  it('smiles once, under the two eyes (R10)', () => {
    const points = samplePath(smile)
    const middle = points[Math.floor(points.length / 2)]

    expect(middle.y).toBeGreaterThan(points[0].y)
    expect(middle.y).toBeGreaterThan(points[points.length - 1].y)
    expect(middle.x).toBeGreaterThan(leftEye.cx)
    expect(middle.x).toBeLessThan(rightEye.cx)
    for (const point of points) expect(point.y).toBeGreaterThan(leftEye.cy)
  })
})
