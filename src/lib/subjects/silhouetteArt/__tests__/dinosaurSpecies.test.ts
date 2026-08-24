import { describe, expect, it } from 'vitest'

import { itKeepsTheSilhouetteContract } from './contract'
import {
  boundingBox,
  closedPolygon,
  crossingsAt,
  gapBetween,
  narrowestWaist,
  pathLength,
  polygonArea,
  polylineOf,
  subpathsOf,
  topAt,
} from './geometry'
import { DINOSAUR_SPECIES, SILHOUETTES, type DinosaurSpecies } from '..'
import { IDENTITY_WIDTH } from '@/lib/subjects/silhouette'
import { distanceToPolyline, samplePath, type StagePoint } from '@/lib/tracing/centreline'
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

/**
 * 옆모습 도안이 공통으로 지는 것 — 카와이 전신형의 세 가지 자 (결정 067 · elephant.ts).
 *
 * `itFacesTheFront`(정면 대칭)의 짝이다. 전신형에는 대칭이 없으므로 그 자리를 **방향**과
 * **비율**이 대신한다: 오른쪽을 보는가(R2 — 판에 나란히 설 때 한 마리만 반대로 서 있으면
 * 어긋나 보인다), 아래가 뭉툭한 혹 둘로 끝나는가, 그리고 눈이 채운 점 하나인가.
 */
const itFacesRight = (
  polygon: readonly StagePoint[],
  eye: { readonly cx: number; readonly cy: number },
) => {
  it('faces right (R2)', () => {
    const box = boundingBox(polygon)
    expect(eye.cx).toBeGreaterThan((box.minX + box.maxX) / 2)

    const front = polygon.reduce((one, other) => (other.x > one.x ? other : one))
    expect(front.x).toBeGreaterThan(eye.cx)
    /* 그 앞선 자리는 주둥이·부리다 — 눈보다 아래에 있다 (이마가 아니라). */
    expect(front.y).toBeGreaterThan(eye.cy)
  })
}

const itStandsOnTwoHumps = (
  polygon: readonly StagePoint[],
  belly: number,
  feet: number,
) => {
  it('stands on two stubby humps (카와이 비율)', () => {
    expect(crossingsAt(polygon, belly)).toHaveLength(2)
    expect(crossingsAt(polygon, feet)).toHaveLength(4)
  })
}

const itSetsOneBigEye = (art: { readonly dots?: readonly { readonly r: number }[] }) => {
  it('sets one big filled dot for the eye (결정 067)', () => {
    expect(art.dots).toHaveLength(1)
    const eye = (art.dots ?? [])[0]
    expect(eye.r).toBeGreaterThanOrEqual(50)
    expect(eye.r).toBeLessThanOrEqual(60)
  })
}

const itSmilesUnderTheEye = (
  smile: string,
  eye: { readonly cx: number; readonly cy: number },
) => {
  it('smiles small, in front of and below the eye (R10)', () => {
    const points = samplePath(smile)
    const middle = points[Math.floor(points.length / 2)]

    /* 웃음은 가운데가 내려앉는다 — 뒤집히면 시무룩한 얼굴이 된다 (R10). */
    expect(middle.y).toBeGreaterThan(points[0].y)
    expect(middle.y).toBeGreaterThan(points[points.length - 1].y)

    for (const point of points) {
      expect(point.x).toBeGreaterThan(eye.cx)
      expect(point.y).toBeGreaterThan(eye.cy)
    }
  })
}

/**
 * 윗선의 봉우리를 센다 — **골판 셋 · 뿔 셋을 형상 자체에 묻는 자** (결정 067).
 *
 * 좌표를 하나씩 적어 두면 도안을 조금만 손봐도 검사가 뜻을 잃는다. 대신 등선을 훑어
 * 내려갔다 다시 오르는 자리를 세면, 그 수가 곧 "등에 몇 개가 서 있는가"다. 8단위 간격은
 * 밑동 200짜리 봉우리를 놓치지 않으면서 등고선의 잔떨림은 봉우리로 세지 않는 값이다.
 */
const topPeaks = (
  polygon: readonly StagePoint[],
  from: number,
  to: number,
  step = 8,
): readonly StagePoint[] => {
  const tops: StagePoint[] = []
  for (let x = from; x <= to; x += step) {
    const y = topAt(polygon, x)
    if (Number.isFinite(y)) tops.push({ x, y })
  }

  return tops.filter(
    (point, index) =>
      index > 0 &&
      index < tops.length - 1 &&
      point.y < tops[index - 1].y &&
      point.y <= tops[index + 1].y,
  )
}

/**
 * 봉우리 끝의 **날카로움** — 꼭짓점에서 `drop`만큼 내려오는 데 걸리는 가로 거리 (결정 069).
 *
 * 뾰족함은 한 높이의 폭으로는 말할 수 없다. 갈래로 세는 자(`crossingsAt`)도 여기서는
 * 못 쓴다 — 뿔은 머리 윗선에 난 봉우리라 어느 높이에서도 몸에서 떨어지지 않는다. 대신
 * **윗선을 따라 걸어 내려가며** 재면 둘 다 잡힌다: 반지름 150짜리 둥근 부채꼴은 끝에서
 * 60 내려오는 데 좌우 120씩 걸리고, 밑동 300·높이 200짜리 삼각형은 45씩 걸린다.
 */
const sharpnessOf = (
  polygon: readonly StagePoint[],
  peak: StagePoint,
  drop: number,
  reach = 200,
): number => {
  const flank = (direction: 1 | -1) => {
    for (let step = 4; step <= reach; step += 4) {
      const y = topAt(polygon, peak.x + direction * step)
      if (!Number.isFinite(y) || y >= peak.y + drop) return step
    }
    return reach
  }
  return flank(1) + flank(-1)
}

/**
 * 스테고사우루스 — 전신형 카와이 옆모습 (그림체 일괄 전환 · 결정 067).
 *
 * 바뀐 것은 자세가 아니라 **비율**이다(§10.2 그림체 개정): 낮고 긴 사실형 몸이 통통한
 * 덩어리가 되고, 작던 머리가 목보다 한 단 크게 솟고, 네 다리가 혹 둘이 됐다. §8.6이
 * 요구한 셋 중 "작은 머리"만 그림체에 밀려 뒤집혔고, 나머지 둘(**골판 셋** · 낮고 긴
 * 몸)은 그대로다.
 *
 * **골판은 뾰족한 삼각형이다** (§8.6 "둥근 부채꼴" 조항 개정 · 결정 069). R10이 금지하는
 * 것은 위협 신호 — 드러낸 이빨 · 세운 발톱 · 으르렁 표정 · 추격 — 이지 **뾰족한 해부학적
 * 특징**이 아니다. 스테고를 스테고로 만드는 것이 등의 삼각 골판이므로, 그것을 둥글게
 * 깎으면 남는 것은 등에 난 혹 셋이다. 얼굴은 그대로 웃는다.
 */
describe('스테고사우루스 — 전신형 카와이 옆모습 (§8.6 R1 · 결정 067)', () => {
  const art = DINOSAUR_SPECIES.stegosaurus
  const polygon = closedPolygon(art.silhouette)
  const smile = art.outlines[1]
  const eye = (art.dots ?? [])[0]

  itFacesRight(polygon, eye)

  /**
   * **골판 셋이 등에서 따로 선다** (§8.6 · R1).
   *
   * 골판 높이에서 경계가 여덟으로 갈리면 그 높이에 덩어리가 넷 있다는 뜻이고, 가장
   * 왼쪽 셋이 골판·가장 오른쪽이 머리다. 그리고 셋 각각의 폭이 붓 자(200)를 넘는다 —
   * §8.6이 "밑동 ≥ 200"이라 쓴 그것이고, 여기서 재는 높이는 밑동 부근이다.
   */
  it('stands three plates apart on the back (§8.6)', () => {
    const crossings = crossingsAt(polygon, 300)
    expect(crossings).toHaveLength(8)

    for (const plate of [0, 2, 4]) {
      expect(crossings[plate + 1] - crossings[plate]).toBeGreaterThanOrEqual(MIN_WAIST)
    }

    expect(topPeaks(polygon, 420, 1500)).toHaveLength(3)
  })

  /**
   * **골판은 끝으로 갈수록 좁아진다** (§8.6 개정 · 결정 069).
   *
   * 옛 판의 골판은 반지름 150짜리 원을 등에 얹은 **둥근 부채꼴**이었고, 그래서 끝에서
   * 60 내려온 자리도 여전히 240만큼 넓었다 — 등에 난 혹 셋이다. 삼각 골판은 그 자리에서
   * 붓 한 폭도 안 되게 좁고, 밑동에서는 붓 폭(200)을 넘는다. 그 **관계**가 뾰족함이다.
   *
   * 폭 200 미만이 여기서 허용되는 근거는 잘록 자의 끝 마감분 예외다(`geometry.ts`
   * FINISHING_ARC) — 가장자리 호 560 안에 갇힌 가느다람은 붓이 아니라 마감의 문제다.
   */
  it('tapers every plate to a point (§8.6 개정 · 결정 069)', () => {
    const peaks = topPeaks(polygon, 420, 1500)
    expect(peaks).toHaveLength(3)

    for (const peak of peaks) {
      expect(sharpnessOf(polygon, peak, 60)).toBeLessThanOrEqual(120)
    }
  })

  /** 골판 셋의 크기 리듬 — 가운데가 가장 높고 앞뒤가 낮다 (뾰족해져도 리듬은 남는다). */
  it('keeps the three plates in a rhythm of sizes (R1)', () => {
    const [rear, middle, front] = topPeaks(polygon, 420, 1500)

    expect(middle.y).toBeLessThan(rear.y)
    expect(middle.y).toBeLessThan(front.y)
  })

  /** 머리는 목선 위로 한 단 솟는다 — 목 높이에서 머리가 몸에서 떨어져 보인다. */
  it('steps the head up out of the neck (카와이 비율)', () => {
    expect(crossingsAt(polygon, 340)).toHaveLength(4)
  })

  itStandsOnTwoHumps(polygon, 760, 870)
  itSmilesUnderTheEye(smile, eye)
  itSetsOneBigEye(art)
})

/**
 * 프테라노돈 — 카와이 비율, **구성은 결정 061 그대로** (몸·날개는 정면, 머리는 옆모습).
 *
 * 이 도안만 옆모습이 아니다. 날개가 "양옆으로" 펼쳐지려면 몸이 정면이라야 하고, 볏이
 * "뒤로 뻗은" 것으로 보이려면 머리가 옆모습이라야 한다 — `pteranodon.ts`가 적어 둔 그
 * 판단은 그림체 전환에서도 그대로다. 카와이가 바꾼 것은 머리와 눈의 크기, 부리의
 * 뭉툭함, 날개 끝의 둥글기뿐이다.
 */
describe('프테라노돈 — 카와이 (정면 몸 + 옆 머리 · 결정 061 · 결정 067)', () => {
  const art = DINOSAUR_SPECIES.pteranodon
  const polygon = closedPolygon(art.silhouette)
  const [, beakLine, rightBone, leftBone] = art.outlines
  const eye = (art.dots ?? [])[0]

  /** 좌우 날개가 나뉘는 축 — 무대 폭의 절반. */
  const AXIS = STAGE_VIEWBOX.width / 2
  const SLACK = 8

  /**
   * **날개가 축의 양쪽으로 똑같이 나간다** (§8.6 · R1).
   *
   * 날개 높이에서 경계가 둘로만 갈리면 그 높이는 왼쪽 끝에서 오른쪽 끝까지 한 덩어리
   * — 곧 몸을 가운데 두고 이어진 한 쌍의 날개다. 그 한 덩어리의 가운데가 축 위에
   * 있어야 날갯짓이지, 한쪽만 손대면 기형이 된다.
   */
  it('spreads one pair of wings, evenly about the axis (§8.6)', () => {
    for (const y of [560, 700]) {
      const crossings = crossingsAt(polygon, y)
      expect(crossings).toHaveLength(2)
      expect(Math.abs((crossings[0] + crossings[1]) / 2 - AXIS)).toBeLessThanOrEqual(SLACK)
      expect(crossings[1] - crossings[0]).toBeGreaterThanOrEqual(1400)
    }
  })

  /** 머리는 날개보다 훨씬 위에 있고, 부리는 오른쪽으로 나간다. */
  it('lifts the head clear above the wings and points the beak right (R1 · R2)', () => {
    expect(topAt(polygon, eye.cx)).toBeLessThan(topAt(polygon, AXIS - 500) - 300)

    const head = crossingsAt(polygon, eye.cy)
    expect(head).toHaveLength(2)
    expect((head[0] + head[1]) / 2).toBeGreaterThan(AXIS)
    expect(eye.cx).toBeGreaterThan(AXIS)
  })

  /** 볏은 뒤로 뻗는다 — 가장 높은 자리가 눈보다 뒤다 (§8.6). */
  it('sweeps the crest back over the head (§8.6)', () => {
    const crown = polygon.reduce((one, other) => (other.y < one.y ? other : one))
    expect(crown.x).toBeLessThan(eye.cx)
  })

  it('runs the beak line forward of the eye — 그것이 관을 부리로 만든다', () => {
    for (const point of samplePath(beakLine)) {
      expect(point.x).toBeGreaterThan(eye.cx)
    }
  })

  it('mirrors the two wing bones about the axis (§8.6)', () => {
    const right = samplePath(rightBone)
    const left = samplePath(leftBone)
    expect(right).toHaveLength(left.length)

    for (let i = 0; i < right.length; i += 1) {
      expect(Math.abs(right[i].x + left[i].x - 2 * AXIS)).toBeLessThanOrEqual(1)
      expect(Math.abs(right[i].y - left[i].y)).toBeLessThanOrEqual(1)
    }
  })

  itSetsOneBigEye(art)
})

/**
 * 트리케라톱스 — 전신형 카와이 옆모습 (그림체 일괄 전환 · 결정 067).
 *
 * §8.6의 셋(**프릴** · 코 위 뿔 하나 · 눈 위 뿔 둘)은 그대로 남고, 비율만 카와이로
 * 갔다. 프릴이 등의 혹으로 읽히지 않게 하는 처방도 그대로다 — 몸과 프릴 사이에
 * **짧고 굵은 목**을 두어 등선에 단을 만든다.
 *
 * **뿔 셋은 뾰족하다** (§8.6 "뿔 끝은 둥글게" 조항 개정 · 결정 069). 트리케라를
 * 트리케라로 만드는 것이 얼굴의 뿔이고, 끝을 둥글게 깎으면 남는 것은 이마의 혹 셋이다.
 * R10이 붙드는 것은 **위협 신호**(이빨·발톱·으르렁·추격)이지 뿔 자체가 아니다 — 그래서
 * 방향은 그대로 지킨다: 셋 다 위·앞을 향하고 아래로 겨누지 않는다. 얼굴은 계속 웃는다.
 */
describe('트리케라톱스 — 전신형 카와이 옆모습 (§8.6 R1 · 결정 067)', () => {
  const art = DINOSAUR_SPECIES.triceratops
  const polygon = closedPolygon(art.silhouette)
  const box = boundingBox(polygon)
  const smile = art.outlines[1]
  const eye = (art.dots ?? [])[0]

  itFacesRight(polygon, eye)

  /**
   * **프릴이 얼굴 뒤에서 솟는다** (§8.6 R1).
   *
   * 형상의 가장 높은 자리가 눈보다 **뒤**에 있고, 그 자리가 등선보다 한참 위다. 앞에
   * 있으면 뿔이 가장 높다는 뜻이고(그러면 프릴이 없거나 작다), 등선과 가까우면 프릴이
   * 아니라 등의 혹이다 — 초안 판들이 번번이 걸린 그 자리다.
   */
  it('raises the frill behind the face and well above the back (R1)', () => {
    const crown = polygon.reduce((one, other) => (other.y < one.y ? other : one))
    expect(crown.x).toBeLessThan(eye.cx)

    const back = box.minX + 0.2 * (box.maxX - box.minX)
    expect(crown.y).toBeLessThan(topAt(polygon, back) - 250)
  })

  /** 뿔 셋 — 프릴 앞의 윗선에서 봉우리 셋으로 센다 (§8.6). */
  it('sets three horns in front of the frill (§8.6)', () => {
    expect(topPeaks(polygon, 1430, 1830)).toHaveLength(3)
  })

  /**
   * **뿔 셋이 전부 끝으로 갈수록 좁아진다** (§8.6 개정 · 결정 069).
   *
   * 밑동이 굵고 끝이 뾰족한 원뿔 — 그 관계를 윗선의 기울기로 잰다. 옛 판의 뿔은
   * 봉우리에서 60 내려오는 데 좌우로 한참을 갔고(둥근 혹), 새 판은 그 절반도 안 간다.
   */
  it('tapers every horn to a point (§8.6 개정 · 결정 069)', () => {
    const peaks = topPeaks(polygon, 1430, 1830)

    for (const peak of peaks) {
      expect(sharpnessOf(polygon, peak, 60)).toBeLessThanOrEqual(130)
    }
  })

  /**
   * **셋 다 위·앞을 향하고 아래로 겨누지 않는다** (R10 — 개정되지 않은 조항).
   *
   * 뿔이 뾰족해지면 방향이 곧 안전의 문제가 된다. 각 뿔의 꼭짓점이 제 밑동보다 위에
   * 있고(위를 향한다), 눈보다 앞의 뿔 둘은 눈보다 위에서 끝난다.
   */
  it('points every horn up and forward, never down (R10)', () => {
    for (const peak of topPeaks(polygon, 1430, 1830)) {
      expect(peak.y).toBeLessThan(eye.cy)
    }
  })

  itStandsOnTwoHumps(polygon, 740, 860)
  itSmilesUnderTheEye(smile, eye)
  itSetsOneBigEye(art)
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
