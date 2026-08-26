import { describe, expect, it } from 'vitest'

import {
  boundingBox,
  closedPolygon,
  columnAt,
  crossingsAt,
  gapBetween,
  isInside,
  narrowestWaist,
  pathLength,
  polygonArea,
  polylineOf,
  radiusAt,
  subpathsOf,
  topAt,
  widthAt,
} from './geometry'
import { SILHOUETTES } from '..'
import { IDENTITY_WIDTH, type SilhouetteArt } from '@/lib/subjects/silhouette'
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
  /**
   * 로켓은 장면 스크래치 라운드에서 새로 그려졌다. **장면의 주인공으로 그린 도안이지만
   * 이 자를 먼저 지난다** — 단계 2가 깨어나는 날 이 종이가 실루엣 채움으로도 놀아야
   * 하고, 그때 다시 그릴 수 없다면 지금 맞춰 두는 것이 맞다.
   */
  { theme: 'rocket', name: '로켓' },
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

  /**
   * 상한만 잰다 — **아래쪽 문턱은 없다** (결정 069).
   *
   * 여기 있던 "적어도 하나"는 열두 도안이 모두 얼굴을 가졌을 때의 사실이었지, 계약이
   * 아니었다. 자연물 셋이 무얼굴로 가면서 사과에는 그을 획이 하나도 남지 않는다 —
   * 실제 사과에 그어진 선이 없기 때문이고, 그것이 이 라운드가 고른 조용한 실루엣이다.
   * 무엇이 그어지는지는 도안마다의 검사가 저마다 붙든다.
   */
  it('keeps identity strokes to twelve at most (결정 058 ①)', () => {
    const strokes = identityStrokes.flatMap((outline) => subpathsOf(outline))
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

/**
 * 자연물 셋의 공통 계약 — **얼굴이 없다** (결정 069 · 오너 판정).
 *
 * 꽃·사과·나비는 눈코입을 달지 않는다. 카와이 일괄 전환(결정 067)이 열두 장 전부에
 * 얼굴을 앉혔지만, 자연물에서 그 얼굴은 실제 모양을 밀어냈다 — 사과는 눈이 앉을 자리를
 * 만드느라 어깨가 둘로 쪼개졌고, 꽃은 꽃심 대신 웃음을 얻었다. 같은 판정이 뒤이어
 * 탈것까지 갔다 — **얼굴은 동물의 경우에만**이고, 자동차의 얼굴은 창문으로 돌아갔다
 * (오너 확정). 동물의 얼굴만 그대로 남는다: 그쪽에서는 얼굴이 곧 그 소재의 모습이다.
 */
const itWearsNoFace = (art: SilhouetteArt) => {
  it('wears no face — 자연물은 눈·코·입을 달지 않는다 (결정 069)', () => {
    expect(art.dots ?? []).toHaveLength(0)
  })
}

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
 * 강아지 — **카와이 정면** (일괄 전환 배치 A · 결정 067).
 *
 * **이 도안의 R1은 혼자 서는 것이 아니라 고양이 옆에 서는 것이다** (동물 블록, §8.5).
 * 둘 다 정면 얼굴형이고 둘 다 점 눈 둘·코 하나·웃음을 가졌으므로, 갈라지는 것은
 * 실루엣뿐이다 — 그리고 그 갈라짐은 **갈래 수**로 잰다:
 *
 *   정수리(y=100) — 고양이는 세모 귀 둘이 골을 사이에 두고 서서 넷, 강아지는 한 덩어리
 *                   돔이라 둘.
 *   뺨 옆(y=600)  — 강아지는 늘어진 귀 끝 둘이 얼굴 밖에 떨어져 나와 여섯, 고양이는 둘.
 *
 * 수염은 고양이의 것이라 강아지에게 두지 않았다.
 */
describe('강아지 — 카와이 정면 (§10.2 R1 · 결정 067)', () => {
  const art = SILHOUETTES.dog
  const polygon = closedPolygon(art.silhouette)
  const [, leftEar, rightEar, smile] = art.outlines
  const dots = art.dots ?? []

  itFacesTheFront(polygon)

  it('domes the crown instead of pointing two ears (고양이와의 구분 ①)', () => {
    expect(crossingsAt(polygon, 100)).toHaveLength(2)
    expect(crossingsAt(polygon, 200)).toHaveLength(2)
  })

  /**
   * **늘어진 귀는 뺨 밖에 떨어져 매달린다** (R1).
   *
   * 여섯 갈래 가운데 바깥 둘씩이 귀 끝이고 가운데 둘이 뺨이다. 귀와 뺨 사이가 벌어져
   * 있어야 귀가 볼의 부기가 아니라 매달린 귀로 읽힌다 — 굵기 50의 경계선 둘이 지나고도
   * 종이가 남아야 하므로 100을 요구한다.
   */
  it('hangs the ears clear of the cheeks (고양이와의 구분 ② · R1)', () => {
    const crossings = crossingsAt(polygon, 600)
    expect(crossings).toHaveLength(6)

    const [, earInner, cheekLeft, cheekRight, earInnerRight] = crossings
    expect(cheekLeft - earInner).toBeGreaterThanOrEqual(100)
    expect(earInnerRight - cheekRight).toBeGreaterThanOrEqual(100)
  })

  /**
   * **귀 안쪽 모서리는 귀에 덮인 얼굴 윤곽이다** (결정 061의 선례 — 실루엣이 감당 못
   * 하는 경계를 획이 대신 긋는다). 좌우 하나씩이고, 양끝 모두 경계에서 떠 있어 칸을
   * 닫지 않는다 (R7).
   */
  it('draws one ear edge down each side, floating clear of the boundary (R7)', () => {
    for (const [ear, side] of [
      [leftEar, -1],
      [rightEar, 1],
    ] as const) {
      const points = samplePath(ear)

      for (const point of points) {
        expect(isInside(point, polygon)).toBe(true)
        expect(Math.sign(point.x - MIDLINE)).toBe(side)
      }
      for (const end of [points[0], points[points.length - 1]]) {
        expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
      }
    }
  })

  it('smiles once, on the midline (R10)', () => {
    const points = samplePath(smile)
    const middle = points[Math.floor(points.length / 2)]

    expect(Math.abs(middle.x - MIDLINE)).toBeLessThanOrEqual(MIRROR_SLACK)
    expect(middle.y).toBeGreaterThan(points[0].y)
    expect(middle.y).toBeGreaterThan(points[points.length - 1].y)
  })

  /** 눈 둘과 그보다 작은 코 하나 — `cat.ts`와 같은 문법 (결정 067). */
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
 * 꽃 — **무얼굴 실물형** (자연물 라운드 · 결정 069).
 *
 * 알아보임을 지는 것은 **꽃잎 사이의 골**이고, 그 골이 얕아지는 순간 꽃은 구름이 된다 —
 * 그래서 이 도안의 검사는 가로줄이 아니라 **중심에서 각도별로 잰 반지름**이다
 * (`radiusAt`). 아래 가운데(270°)는 골이고 거기서 줄기가 내려온다.
 *
 * 얼굴이 빠진 자리는 **꽃심**이 잇는다 — 송이 한가운데의 트인 고리 하나. 눈 둘과 웃음이
 * 지던 "여기가 가운데다"를 실제 꽃의 부위가 대신 진다. 고리는 한 군데가 트여 있어 칸을
 * 닫지 않는다 (R7 — 결정 048의 "칸 안에 칸을 둘 수 없다"가 시각에서도 깨지지 않는다).
 */
describe('꽃 — 무얼굴 실물형 (§10.2 R1 · 결정 069)', () => {
  const art = SILHOUETTES.flower
  const polygon = closedPolygon(art.silhouette)
  const [, heart] = art.outlines
  /** 송이의 중심 — 꽃잎 다섯이 여기서 뻗는다. */
  const BLOOM = { x: MIDLINE, y: 338 }

  itFacesTheFront(polygon)
  itWearsNoFace(art)

  it('cuts a deep valley between the petals (R1)', () => {
    const tips = [90, 18, 162].map((angle) => radiusAt(polygon, BLOOM, angle))
    const valleys = [54, 126].map((angle) => radiusAt(polygon, BLOOM, angle))

    for (const tip of tips) {
      for (const valley of valleys) {
        expect(tip - valley).toBeGreaterThanOrEqual(50)
      }
    }
  })

  it('lifts one petal above the rest (R1)', () => {
    expect(widthAt(polygon, 100)).toBeLessThanOrEqual(320)
    expect(widthAt(polygon, 250)).toBeGreaterThanOrEqual(700)
  })

  /** 줄기는 가운데 선 위에 서고 붓 두 폭을 넘긴다 (R6 · 결정 064의 이월 관찰 항목). */
  it('stands the bloom on one chubby stem (R6)', () => {
    for (const y of [700, 800]) {
      const crossings = crossingsAt(polygon, y)

      expect(crossings).toHaveLength(2)
      expect(crossings[1] - crossings[0]).toBeGreaterThanOrEqual(MIN_WAIST)
      expect(Math.abs((crossings[0] + crossings[1]) / 2 - MIDLINE)).toBeLessThanOrEqual(
        MIRROR_SLACK,
      )
    }
  })

  /**
   * **꽃심은 트인 고리 하나** (R1 · R7 · 결정 069).
   *
   * 지름을 재는 이유: 작으면 잉크 얼룩이고, 크면 꽃잎 골까지 밀고 나가 고리가 아니라
   * 두 번째 경계선이 된다. 트임을 재는 이유: 닫히는 순간 꽃심은 색이 멎는 칸이 된다.
   */
  it('opens one ring at the heart of the bloom (R1 · R7)', () => {
    expect(art.outlines).toHaveLength(2)

    const points = samplePath(heart)
    const box = boundingBox(points)

    for (const span of [box.width, box.height]) {
      expect(span).toBeGreaterThanOrEqual(260)
      expect(span).toBeLessThanOrEqual(320)
    }
    expect(Math.abs((box.minX + box.maxX) / 2 - MIDLINE)).toBeLessThanOrEqual(MIRROR_SLACK)
    expect(Math.abs((box.minY + box.maxY) / 2 - BLOOM.y)).toBeLessThanOrEqual(40)

    const head = points[0]
    const tail = points[points.length - 1]
    expect(Math.hypot(tail.x - head.x, tail.y - head.y)).toBeGreaterThanOrEqual(60)

    for (const point of points) {
      expect(isInside(point, polygon)).toBe(true)
      expect(distanceToPolyline(point, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
    }
  })
})

/**
 * 나비 — **무얼굴 실물형** (자연물 라운드 · 결정 069).
 *
 * 실루엣은 옛 판 그대로다 — 정면, 좌우 대칭, 활짝 편 날개 넷. 바뀐 것은 몸통에서
 * 얼굴이 내려오고(눈 둘·웃음), **아래 날개의 무늬 점 둘도 함께 지워졌다**는 것이다
 * (오너 판정: "안에 찍혀 있는 점이 못생겨 보인다"). 지운 자리를 메우는 것은 색이 아니라
 * **더듬이**다 — 실제 나비처럼 끝이 곤봉으로 맺히는 획 둘이 이 도안의 정체성 획 전부다.
 */
describe('나비 — 무얼굴 실물형 (§10.2 R1 · 결정 069)', () => {
  const art = SILHOUETTES.butterfly
  const polygon = closedPolygon(art.silhouette)
  const antennae = art.outlines.slice(1)

  itFacesTheFront(polygon)
  itWearsNoFace(art)

  /**
   * **날개 넷이 몸통 하나를 두른다** (R1).
   *
   *   y=200 — 둘. 머리만 지나는 높이다(그 위는 더듬이의 종이다).
   *   y=300 — 여섯. 위 날개 둘 사이로 머리가 솟아 있다는 뜻이다.
   *   y=900 — 여섯. 아래 날개 둘 사이로 배가 내려온다는 뜻이다.
   *
   * 그리고 그 사이 어딘가에서 폭이 한 번 잘록해진다 — 위 날개와 아래 날개를 가르는
   * 골이고, 그 골이 없으면 날개는 넷이 아니라 둘이다.
   */
  it('spreads four wings around one body (R1)', () => {
    expect(crossingsAt(polygon, 200)).toHaveLength(2)
    expect(crossingsAt(polygon, 300)).toHaveLength(6)
    expect(crossingsAt(polygon, 900)).toHaveLength(6)

    expect(widthAt(polygon, 700)).toBeLessThan(widthAt(polygon, 500) - 100)
    expect(widthAt(polygon, 800)).toBeGreaterThan(widthAt(polygon, 700))
  })

  it('runs each antenna from the head out to open paper (결정 061)', () => {
    expect(antennae).toHaveLength(2)

    for (const antenna of antennae) {
      const points = samplePath(antenna)
      expect(isInside(points[0], polygon)).toBe(true)
      expect(isInside(points[points.length - 1], polygon)).toBe(false)
    }
  })

  /**
   * **더듬이 끝은 곤봉으로 맺힌다** (R1 · 결정 069).
   *
   * 곧게 뻗은 두 선은 나비의 더듬이가 아니라 안테나이고, 얼굴을 지운 나비에서 그 둘은
   * 유일한 디테일이다. 실제 나비의 더듬이는 끝에서 부풀거나 말리므로, 끝머리의 방향이
   * 대의 방향에서 크게 꺾이는 것으로 그 맺힘을 잰다 — 곧은 선이면 0°에 가깝다.
   */
  it('clubs each antenna at its far end (R1 · 결정 069)', () => {
    expect(antennae).toHaveLength(2)

    for (const antenna of antennae) {
      const points = samplePath(antenna)
      const at = (ratio: number) => points[Math.round((points.length - 1) * ratio)]

      const shaft = Math.atan2(at(0.55).y - at(0.3).y, at(0.55).x - at(0.3).x)
      const tip = Math.atan2(at(1).y - at(0.85).y, at(1).x - at(0.85).x)
      let turn = ((tip - shaft) * 180) / Math.PI
      while (turn > 180) turn -= 360
      while (turn < -180) turn += 360

      expect(Math.abs(turn)).toBeGreaterThanOrEqual(60)
    }
  })

  /** 좌우 한 쌍 — 가운데 선에 대고 뒤집은 같은 획이다 (정면 대칭). */
  it('mirrors the two antennae about the midline (결정 067)', () => {
    const [right, left] = antennae.map((antenna) => samplePath(antenna))
    expect(right).toHaveLength(left.length)

    for (let i = 0; i < right.length; i += 1) {
      expect(Math.abs(right[i].x + left[i].x - 2 * MIDLINE)).toBeLessThanOrEqual(1)
      expect(Math.abs(right[i].y - left[i].y)).toBeLessThanOrEqual(1)
    }
  })
})

/**
 * 사과 — **무얼굴 실물형**, 3차 판 (자연물 라운드 · 결정 069).
 *
 * 2차 판에서 남은 둘을 이 판이 고친다 — **얼굴**과 **쪼개진 어깨**. 눈 둘과 웃음이
 * 내려오면서 몸이 그것들을 앉힐 이유가 사라졌고, 그러자 원 둘의 합집합으로 부풀렸던
 * 어깨도 함께 사라진다. 남는 것은 한 덩어리 둥근 몸에 꼭지와 잎이 달린 조용한 실루엣이다.
 *
 * 왕관의 문법은 2차 판 그대로 이어받는다:
 *
 *   **꼭지** — 가운데에 곧게 선 굵은 기둥. 형상의 가장 높은 자리는 여기다.
 *   **잎**   — 꼭지 어깨에서 오른쪽으로 **눕는다**. 윗선이 잎 길이 내내 같은 높이에
 *              머물고(솟지 않는다), 길이는 꼭지 굵기를 넘지 않는다(작다).
 *
 * 그래서 이 판의 자는 "왕관이 몇 갈래인가"가 아니라 **어느 쪽으로 뻗었는가**를 잰다.
 * 갈래 수는 잎이 꼭지에서 갈라져 나오는 높이에 따라 바뀌지만, 눕는다는 사실은 잎이
 * 잎으로 읽히는 조건 그 자체라 도안을 손봐도 뜻이 남는다.
 *
 * 잎과 어깨 사이의 **흰 골**도 함께 잰다. 경계선이 굵기 50이라 그 골이 좁으면 잉크가
 * 메워 버리고, 메워진 잎은 잎이 아니라 어깨에 난 혹이 된다.
 *
 * 바닥은 **얕은 보조개**다. 1차 판은 골이 깊어 체리 두 알로 읽혔다(반려 사유 ②).
 *
 * 대칭은 몸에만 건다. 잎을 좌우에 하나씩 두면 뿔 둘로 읽히고, 과일의 잎은 한쪽에만
 * 난다.
 */
describe('사과 — 무얼굴 실물형 (§10.2 R1 · 결정 069)', () => {
  const art = SILHOUETTES.apple
  const polygon = closedPolygon(art.silhouette)
  const box = boundingBox(polygon)

  /** 어깨보다 위, 잎보다 아래 — 이 높이를 지나는 것은 꼭지뿐이다. */
  const STEM_HEIGHT = 380
  /** 잎이 어깨 위를 지나가는 구간 — 흰 골과 잎 윗선은 여기서 잰다. */
  const ALONG_THE_LEAF = [1120, 1160, 1200, 1240] as const

  const highest = polygon.reduce((one, other) => (other.y < one.y ? other : one))
  const leafTip = polygon
    .filter((point) => point.y < STEM_HEIGHT)
    .reduce((one, other) => (other.x > one.x ? other : one))

  itWearsNoFace(art)

  /** 그을 획이 하나도 없다 — 실제 사과에는 그어진 선이 없다 (결정 069). */
  it('draws nothing but its own boundary (결정 069)', () => {
    expect(art.outlines).toHaveLength(1)
    expect(art.outlines[0]).toBe(art.silhouette)
  })

  it('faces the front from the shoulders down — 몸은 대칭이다 (결정 067)', () => {
    for (let y = 500; y <= 900; y += 50) {
      const crossings = crossingsAt(polygon, y)
      if (crossings.length < 2) continue

      const middle = (crossings[0] + crossings[crossings.length - 1]) / 2
      expect(Math.abs(middle - MIDLINE)).toBeLessThanOrEqual(MIRROR_SLACK)
    }
  })

  /** 꼭지 — 가운데에 선 굵은 기둥 하나. 붓이 지나갈 수 있는 굵기다 (R6). */
  it('plants one thick stem on the midline (R1 · R6)', () => {
    const crossings = crossingsAt(polygon, STEM_HEIGHT)
    expect(crossings).toHaveLength(2)

    const [left, right] = crossings
    expect(right - left).toBeGreaterThanOrEqual(MIN_WAIST)
    expect(Math.abs((left + right) / 2 - MIDLINE)).toBeLessThanOrEqual(MIRROR_SLACK)
  })

  /**
   * **잎은 오른쪽으로 눕고, 꼭지 위로 솟지 않는다** (R1).
   *
   * 1차 판이 양파 싹으로 읽힌 이유가 "잎이 꼭지보다 높이 솟았다"였으므로, 자는 잎이
   * 꼭지 머리보다 얼마나 높은가를 잰다. 60은 굵기 50의 경계선 하나가 지나는 높이다 —
   * 그보다 낮게 솟는 것은 눈에 "솟았다"로 읽히지 않는다.
   */
  it('lays the leaf out to the right, no higher than the stem (R1)', () => {
    expect(leafTip.x).toBeGreaterThan(MIDLINE + 250)

    const stemTop = topAt(polygon, MIDLINE)
    expect(stemTop - highest.y).toBeLessThanOrEqual(60)
    expect(highest.x).toBeGreaterThan(MIDLINE)
  })

  /** 눕는다 = 잎 윗선이 길이 내내 같은 높이에 머문다. */
  it('keeps the leaf nearly level along its length (R1)', () => {
    const ridge = ALONG_THE_LEAF.map((x) => topAt(polygon, x))
    expect(Math.max(...ridge) - Math.min(...ridge)).toBeLessThanOrEqual(60)
  })

  /** 잎과 어깨 사이에 흰 골 — 메워지면 잎이 아니라 어깨 혹이다. */
  it('floats the leaf clear of the shoulder (R1 · R6)', () => {
    for (const x of ALONG_THE_LEAF) {
      const [, leafBottom, shoulder] = columnAt(polygon, x)
      expect(shoulder - leafBottom).toBeGreaterThanOrEqual(100)
    }
  })

  /** 잎은 꼭지보다 작다 — 꼭지 옆으로 나온 길이가 꼭지 굵기를 넘지 않는다. */
  it('keeps the leaf shorter than the stem is thick (R1)', () => {
    const [stemLeft, stemRight] = crossingsAt(polygon, STEM_HEIGHT)
    expect(leafTip.x - stemRight).toBeLessThanOrEqual(stemRight - stemLeft)
  })

  /** 바닥은 얕은 보조개 — 깊으면 체리 두 알로 읽힌다. */
  it('dimples the bottom shallowly (R1)', () => {
    const column = columnAt(polygon, MIDLINE)
    const dimple = box.maxY - column[column.length - 1]

    expect(dimple).toBeGreaterThanOrEqual(20)
    expect(dimple).toBeLessThanOrEqual(45)
  })

  /**
   * **몸은 한 덩어리다 — 어깨가 둘로 쪼개지지 않는다** (오너 판정 · 결정 069).
   *
   * 카와이 판의 몸은 원 둘의 합집합이었고, 그 사이의 깊은 골은 사과가 아니라 **두 알**로
   * 읽혔다. 실제 사과의 위는 꼭지 옆에서 곧바로 어깨로 흘러내린다 — 옆구리 윗선이 꼭지에서
   * 멀어질수록 거의 내려가기만 한다는 것이 그 말이다. 오른쪽은 잎이 지나가므로 왼쪽
   * 옆구리에서 잰다.
   *
   * **다시 솟는 것을 30까지 허용한다** — 오너가 "위 홈을 없애거나 아주 얕게"라고 한 그
   * 아주 얕은 자리다. 홈이 아예 없는 돔은 사과가 아니라 양파로 읽혔다(시안 기록).
   */
  it('keeps the body one round mass (오너 판정 · 결정 069)', () => {
    const [stemLeft] = crossingsAt(polygon, STEM_HEIGHT)

    const atTheStem = topAt(polygon, stemLeft - 30)
    for (let x = stemLeft - 30; x > box.minX + 80; x -= 20) {
      expect(atTheStem - topAt(polygon, x)).toBeLessThanOrEqual(30)
    }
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
 * 로켓 — **정면 대칭의 무얼굴 탈것** (장면 스크래치 1단계).
 *
 * 우주 칸을 여는 도안이다. 자동차가 세운 문법을 그대로 잇는다 — **탈것은 구조로 읽힌다**:
 * 얼굴 대신 원뿔 머리 · 통 몸통 · 펼쳐진 지느러미 · 둥근 창이 R1을 진다.
 *
 * 그래서 이 도안의 자는 갈래 수로 잰다: 위에서는 하나(원뿔), 아래에서는 셋(지느러미
 * 둘과 치마). 그 셋이 붙으면 로켓이 아니라 종이 되고, 갈라지지 않으면 총알이 된다.
 */
describe('로켓 — 정면 대칭의 무얼굴 탈것 (§10.2 R1 · R3 · R7)', () => {
  const art = SILHOUETTES.rocket
  const polygon = closedPolygon(art.silhouette)
  const [, seam, window] = art.outlines

  itFacesTheFront(polygon)

  /** 얼굴은 동물만 (오너 확정 · 결정 070) — 자동차와 같은 자리에 선다. */
  it('wears no face — 탈것은 구조로 읽힌다 (결정 070)', () => {
    expect(art.dots ?? []).toHaveLength(0)
  })

  /**
   * **위는 하나, 아래는 셋** (R1).
   *
   * 정수리에서는 원뿔 하나가 지나 둘로 갈리고, 바닥 가까이에서는 지느러미 둘이 치마
   * 양옆에 떨어져 서서 여섯으로 갈린다.
   */
  it('tapers to one cone and lands on three lumps (R1)', () => {
    expect(crossingsAt(polygon, 200)).toHaveLength(2)
    expect(crossingsAt(polygon, 600)).toHaveLength(2)
    expect(crossingsAt(polygon, 900)).toHaveLength(6)
  })

  /** 지느러미는 몸통보다 훨씬 넓게 펴진다 — 좁으면 지느러미가 아니라 밑동이다. */
  it('spreads the fins wide of the body (R1)', () => {
    expect(widthAt(polygon, 860)).toBeGreaterThanOrEqual(widthAt(polygon, 600) + 400)
  })

  /**
   * **창은 아래가 트인 고리 하나** (R1 · R7 · 꽃심의 선례, 결정 069).
   *
   * 닫히는 순간 창은 색이 멎는 칸이 된다. 지름을 재는 이유는 꽃심과 같다 — 작으면
   * 잉크 얼룩이고, 크면 몸통 경계까지 밀고 나가 두 번째 경계선이 된다.
   */
  it('opens one ring for the window (R1 · R7)', () => {
    const points = samplePath(window)
    const box = boundingBox(points)

    expect(box.width).toBeGreaterThanOrEqual(240)
    expect(box.width).toBeLessThanOrEqual(300)
    expect(Math.abs((box.minX + box.maxX) / 2 - MIDLINE)).toBeLessThanOrEqual(MIRROR_SLACK)

    const head = points[0]
    const tail = points[points.length - 1]
    expect(Math.hypot(tail.x - head.x, tail.y - head.y)).toBeGreaterThanOrEqual(60)

    for (const point of points) {
      expect(isInside(point, polygon)).toBe(true)
      expect(distanceToPolyline(point, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
    }
  })

  /** 코 이음선은 창 위에 있고, 양 끝이 경계에서 떠 있다 (R7). */
  it('rings the nose above the window, floating clear of the boundary (R7)', () => {
    const seamPoints = samplePath(seam)
    const windowTop = Math.min(...samplePath(window).map((point) => point.y))

    for (const point of seamPoints) expect(point.y).toBeLessThan(windowTop)
    for (const end of [seamPoints[0], seamPoints[seamPoints.length - 1]]) {
      expect(distanceToPolyline(end, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
    }
  })

  /** 그을 것은 둘뿐이다 — 이음선과 창. 잔선이 늘면 정면 얼굴로 읽히기 시작한다. */
  it('draws nothing but the seam and the window', () => {
    expect(art.outlines).toHaveLength(3)
  })
})

/**
 * 자동차 — 카와이 옆모습, **얼굴 없는 구조형 탈것** (오너 확정 · 결정 067 개정).
 *
 * 카와이 일괄 전환은 앞유리에 점 눈 둘과 웃음을 앉혔고, 그 판을 오너가 물렸다:
 * **"얼굴은 동물의 경우에만."** 자연물 셋이 무얼굴로 간 판정(결정 069)이 탈것까지
 * 이어진 것이고, 자동차에서 얼굴이 밀어낸 것은 사과의 어깨와 같은 종류다 — 눈 둘과
 * 웃음이 캐빈을 차지하는 동안 **창문**이 자리를 잃었다.
 *
 * 그래서 R1을 지는 셋이 원래 자리로 돌아온다: **부푼 바퀴 둘 · 솟은 캐빈 · 창문**.
 * 창문은 결정 063 이전의 허리선 한 획이 아니라 **아래가 트인 아치 둘**이다 — 위와
 * 양옆이 막히고 아래로 열려 있어 칸을 닫지 않으면서(R7) "여기가 유리다"를 허리선보다
 * 분명히 말한다. 둘의 크기는 일부러 다르다 — 같은 크기의 아치 둘이 나란하면 그것은
 * 창이 아니라 눈썹이고, 이 라운드가 지운 것이 그 얼굴이다.
 *
 * 바퀴 축 점 둘은 그대로 남는다 — 얼굴이 아니라 구조다. 30굵기 고리는 지름 380짜리
 * 바퀴 안에서 갈고리로 읽혔고, 채운 점이 그 자리를 대신한다.
 */
describe('자동차 — 카와이 옆모습 · 창문 구조 (§10.2 R1 · R3 · R7 · 오너 확정)', () => {
  const art = SILHOUETTES.car
  const polygon = closedPolygon(art.silhouette)
  const box = boundingBox(polygon)
  const structure = art.outlines.slice(1)
  const [rearWindow, frontWindow] = structure
  const dots = art.dots ?? []
  const [rearHub, frontHub] = dots

  const pointsOf = (d: string) => samplePath(d)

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
   * **얼굴은 동물만** (오너 확정).
   *
   * 남는 점은 바퀴 축 둘뿐이고 둘 다 차 아래쪽 바퀴 안에 있다 — 캐빈에는 아무 점도
   * 찍히지 않는다. 그을 획도 창문·문이라 웃음이 끼어들 자리가 없다.
   */
  it('wears no face — 눈도 웃음도 없다 (오너 확정)', () => {
    expect(dots).toHaveLength(2)
    for (const dot of dots) expect(dot.cy).toBeGreaterThan(box.minY + 0.5 * box.height)
    expect(structure).toHaveLength(2)
  })

  /**
   * **축이 바퀴 가운데를 벗어나면** 굴러가는 바퀴가 아니라 바퀴에 박힌 못이 된다.
   */
  it('sets one hub dot in the middle of each wheel (R3)', () => {
    expect(rearHub.cy).toBe(frontHub.cy)
    expect(frontHub.cx).toBeGreaterThan(rearHub.cx)

    for (const hub of [rearHub, frontHub]) {
      expect(Math.abs(hub.cx - centreOfLumpAt(hub.cx, hub.cy))).toBeLessThanOrEqual(30)
    }
  })

  /**
   * **창문 둘 — 아래가 트인 아치** (R1 · R7).
   *
   * 위와 양옆이 막히고 아래로만 열린다: 두 끝이 그 획의 가장 낮은 자리이고, 그 사이
   * 어디에도 아래를 막는 점이 없다. 아치는 지붕 쪽으로 솟아야 창으로 읽힌다 — 납작하면
   * 그것은 창이 아니라 옛 허리선이다.
   */
  it('opens two side windows under the roof — 아래가 트인 아치 (R7)', () => {
    for (const window of [rearWindow, frontWindow]) {
      const points = pointsOf(window)
      const head = points[0]
      const tail = points[points.length - 1]
      const sill = Math.max(head.y, tail.y)

      for (const point of points) expect(point.y).toBeLessThanOrEqual(sill)
      expect(Math.min(...points.map((point) => point.y))).toBeLessThanOrEqual(sill - 100)

      // 캐빈 안에 뜬다 — 어느 점도 경계에 닿지 않는다.
      for (const point of points) {
        expect(distanceToPolyline(point, polygon)).toBeGreaterThanOrEqual(CLEAR_OF_BOUNDARY)
      }
    }
  })

  /**
   * **창 둘은 나란하되 같지 않다.** 같은 크기의 아치 둘이 나란히 서면 눈썹으로 읽히고,
   * 그것이 이 라운드가 지운 얼굴의 다른 이름이다 — 뒤 창은 넓고 네모지고, 앞 창은
   * 보닛 쪽으로 누워 좁다.
   */
  it('sets the two windows side by side, a pillar apart and unlike (결정 058 ②)', () => {
    const rear = pointsOf(rearWindow).map((point) => point.x)
    const front = pointsOf(frontWindow).map((point) => point.x)
    const spanOf = (xs: readonly number[]) => Math.max(...xs) - Math.min(...xs)

    expect(Math.min(...front)).toBeGreaterThan(Math.max(...rear))
    expect(spanOf(rear)).toBeGreaterThan(spanOf(front) + 30)
  })
})
