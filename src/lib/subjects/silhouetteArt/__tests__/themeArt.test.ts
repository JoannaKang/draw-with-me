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
 * 그것이다. 자는 옛 공룡 종 셋에 쓰던 것과 같다(결정 076 전의 `dinosaurSpecies.test.ts`) — A4가 사람에게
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
 * 정체성 획 끝이 경계에서 떨어져 있어야 하는 거리 (옛 공룡 종 계약과 같은 값).
 *
 * 경계는 50 굵기라 중심선에서 25가 잉크고, 정체성 획의 반폭 15를 더한 40이 “닿는다”의
 * 물리적 경계선이다. 여유 5를 얹어 45. 이 거리가 지켜지면 그 끝은 경계와 함께 칸을
 * 닫을 수 없다 (R7).
 */
const CLEAR_OF_BOUNDARY = 45

/**
 * **고양이·강아지·코끼리·물고기·공룡은 이 자를 떠났다** (결정 076 · 동물 라운드). 장면 주인공
 * 규칙(scene-hero-art v3.1)으로 다시 그려졌고, 그 자산들의 계약은 `sceneHeroArt.test.ts`에
 * 있다 — R5·R6·결정 058 디테일 5조·067 카와이 몸틀(정면 대칭 · 수염 셋 · 점 눈 등)은 장면
 * 주인공에서 폐지됐다. 그 자산들의 채움 종이가 존재하지 않는다는 것도 거기서 붙든다.
 * 남은 다섯은 아직 옛 그림체이고(076 로드맵의 사물 라운드 대기), 이 자가 계속 붙든다.
 */
const CASES: ReadonlyArray<{ readonly theme: ThemeSlug; readonly name: string }> = [
  { theme: 'flower', name: '꽃' },
  { theme: 'apple', name: '사과' },
  { theme: 'butterfly', name: '나비' },
  /**
   * 자동차는 이 자를 지나지 않고 있었다 — 결정 055가 실작으로 남겨 둔 자산이라 "실작 교체
   * 라운드에서 붙인다"의 대상이 아니었기 때문이다. 그림체 일괄 전환에서 다시 그려지므로
   * 여기서 합류시켰다 (결정 067).
   */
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
