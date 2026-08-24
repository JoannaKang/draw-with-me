import { distanceToPolyline, samplePath, type StagePoint } from '@/lib/tracing/centreline'

/**
 * 실루엣 기하를 재는 자 — 종 도안 계약 테스트(§10.4 A4)가 쓰는 계산만 모았다.
 *
 * `contract.ts`가 여덟 테마 공통의 “닫혔는가 · 무대 위인가 · 경계에서 시작하는가”를
 * 본다면, 여기 있는 것은 **실작에만 걸리는 치수**다 — 크기(R5)·잘록 폭(R6)·정체성 획의
 * 디테일 규칙(결정 058). 자리표시자에는 걸지 않는다: 이미 아는 미달은 회귀가 아니다
 * (결정 055의 같은 판단).
 */

/** 닫힌 path d를 폴리곤으로 — 첫 점으로 되돌아오는 점 목록. */
export const closedPolygon = (d: string): readonly StagePoint[] => {
  const points = samplePath(d.replace(/[Zz]/g, ''))
  if (points.length < 3) return []
  const first = points[0]
  const last = points[points.length - 1]
  return first.x === last.x && first.y === last.y ? points : [...points, first]
}

/** 신발끈 공식. 되돌아오는 점이 포함된 폴리곤을 전제한다. */
export const polygonArea = (polygon: readonly StagePoint[]): number => {
  let sum = 0
  for (let i = 1; i < polygon.length; i += 1) {
    sum += polygon[i - 1].x * polygon[i].y - polygon[i].x * polygon[i - 1].y
  }
  return Math.abs(sum) / 2
}

export const boundingBox = (polygon: readonly StagePoint[]) => {
  const xs = polygon.map((point) => point.x)
  const ys = polygon.map((point) => point.y)
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  }
}

/** 짝수-홀수 규칙. 경계 위의 점은 판정하지 않는다 — 부르는 쪽이 안쪽 점만 넘긴다. */
export const isInside = (point: StagePoint, polygon: readonly StagePoint[]): boolean => {
  let inside = false
  for (let i = 0, j = polygon.length - 2; i < polygon.length - 1; j = i, i += 1) {
    const a = polygon[i]
    const b = polygon[j]
    if (a.y > point.y !== b.y > point.y) {
      const crossing = a.x + ((point.y - a.y) * (b.x - a.x)) / (b.y - a.y)
      if (point.x < crossing) inside = !inside
    }
  }
  return inside
}

/**
 * **끝 마감분 예외** — 가장자리를 이만큼 이내로 돌아 만나는 두 점은 잘록으로 세지 않는다.
 *
 * §8.6이 명시적으로 허용한 것이 이 예외다: 골판은 “끝은 둥글게 — 폭 160 미만 구간은
 * **끝 마감분**에 한한다”, 뿔은 “밑동 ≥ 200에서 **둥근 끝으로 좁아진다**”. 둥근 발끝·
 * 꼬리 끝·부리 끝도 같은 종류다. 그런 마감은 폭이 0으로 수렴하는 것이 정상이므로,
 * 폭만 재는 자는 모든 도안을 떨어뜨린다.
 *
 * 가려내는 기준은 **가장자리 호의 길이**다: 마감 캡은 두 점을 짧게 잇고(끝을 돌아가는
 * 길이가 곧 캡의 크기다), 진짜 잘록 — 다리·목·꼬리 — 은 어느 쪽으로 돌아도 멀다.
 * 560은 그 경계선이다. 지름 200의 둥근 마감은 돌아가는 호가 약 314, 밑동 200에서
 * 둥글게 좁아지는 뿔 끝은 약 500이라 둘 다 마감으로 걸러지고, 길이 200에 폭 210인
 * 다리는 발을 돌아 약 630이라 그대로 잰다. 뒤집어 말하면 이 자는 **가장자리 280
 * 이내에 갇힌 가느다람은 보지 않는다** — 계약이 허용한 것이 정확히 그것이다.
 */
const FINISHING_ARC = 560

/**
 * 가장 좁은 내부 잘록 폭 — 없으면 `Infinity`.
 *
 * 경계 위 두 점을 잇는 현 가운데, ① 양쪽 호가 모두 끝 마감분보다 길고, ② 중점이 형상
 * 안에 있고, ③ 중점이 경계에서 현 길이의 0.4배 이상 떨어진 것만 잰다.
 *
 * ②는 골판 사이의 홈처럼 **밖으로 열린 틈**을 걸러낸다. ③은 그 홈의 입구에서 생기는
 * 가짜 잘록을 걸러낸다 — 홈 바닥을 아슬아슬하게 지나는 현은 중점이 형상 안에 들어오지만
 * 경계에 붙어 있다. 진짜 잘록에서는 중점이 정확히 폭의 절반만큼 떨어져 있으므로 0.4배
 * 문턱을 언제나 넘는다: 좁은 잘록을 숨겨 주는 문턱이 아니다.
 */
export function narrowestWaist(polygon: readonly StagePoint[]): number {
  const ring = polygon.slice(0, polygon.length - 1)
  const count = ring.length
  if (count < 8) return Infinity

  const walked: number[] = [0]
  for (let i = 0; i < count; i += 1) {
    const a = ring[i]
    const b = ring[(i + 1) % count]
    walked.push(walked[i] + Math.hypot(b.x - a.x, b.y - a.y))
  }
  const perimeter = walked[count]

  let narrowest = Infinity
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      const arc = walked[j] - walked[i]
      if (Math.min(arc, perimeter - arc) < FINISHING_ARC) continue

      const a = ring[i]
      const b = ring[j]
      const span = Math.hypot(b.x - a.x, b.y - a.y)
      if (span >= narrowest) continue

      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      if (!isInside(middle, polygon)) continue
      if (distanceToPolyline(middle, polygon) < 0.4 * span) continue

      narrowest = span
    }
  }
  return narrowest
}

/** 한 path 문자열 안의 하위 경로들 — 눈 둘을 한 획으로 적는 경우가 있다. */
export const subpathsOf = (d: string): readonly string[] =>
  d
    .split(/(?=M)/)
    .map((part) => part.trim())
    .filter(Boolean)

export const polylineOf = (d: string): readonly StagePoint[] => samplePath(d)

export const pathLength = (d: string): number => {
  const points = samplePath(d)
  let total = 0
  for (let i = 1; i < points.length; i += 1) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  return total
}

/**
 * 어떤 높이에서 경계를 가로지르는 x들 — 왼쪽부터 (결정 067).
 *
 * **실루엣이 그 높이에서 몇 갈래인지를 세는 자다.** 정면 도안의 식별자는 대개 갈래로
 * 나타난다 — 이마 높이에서 여섯 번 갈리면 머리 하나와 떨어져 선 귀 둘이고, 네 번
 * 갈리면 골을 사이에 둔 뾰족한 귀 둘이다. 좌표를 하나씩 적어 확인하던 것을 형상
 * 자체에 묻는 방식으로 바꾼 것이라, 도안을 조금 손봐도 뜻이 살아 있는 검사가 된다.
 */
export const crossingsAt = (
  polygon: readonly StagePoint[],
  y: number,
): readonly number[] =>
  polygon
    .map((point, index) => [point, polygon[(index + 1) % polygon.length]] as const)
    .filter(([a, b]) => a.y > y !== b.y > y)
    .map(([a, b]) => a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y))
    .sort((one, other) => one - other)

/** 그 높이에서 형상이 차지하는 전체 폭 — 가장 왼쪽 갈래에서 가장 오른쪽 갈래까지. */
export const widthAt = (polygon: readonly StagePoint[], y: number): number => {
  const crossings = crossingsAt(polygon, y)
  return crossings.length < 2 ? 0 : crossings[crossings.length - 1] - crossings[0]
}

/** 어떤 세로줄이 경계를 가로지르는 y들 — 위에서부터. `crossingsAt`의 세로 짝. */
export const columnAt = (
  polygon: readonly StagePoint[],
  x: number,
): readonly number[] =>
  polygon
    .map((point, index) => [point, polygon[(index + 1) % polygon.length]] as const)
    .filter(([a, b]) => a.x > x !== b.x > x)
    .map(([a, b]) => a.y + ((x - a.x) * (b.y - a.y)) / (b.x - a.x))
    .sort((one, other) => one - other)

/**
 * 그 세로줄에서 형상의 **윗선** — 옆모습 도안의 등선을 재는 자 (결정 067).
 *
 * 전신형 카와이에서 머리가 지배한다는 것은 세로줄의 두께가 아니라 **높이**로 나타난다:
 * 사실형 옆모습의 머리는 등선 아래에 얹히지만, 카와이의 머리는 등선 위로 솟는다.
 * 두께로 재면 아래를 지나는 다리가 섞여 들어와 자가 흐려진다.
 */
export const topAt = (polygon: readonly StagePoint[], x: number): number => {
  const crossings = columnAt(polygon, x)
  return crossings.length === 0 ? NaN : crossings[0]
}

/**
 * 어떤 방향으로 뻗은 반직선이 경계와 만나는 가장 먼 자리까지의 거리 (결정 067).
 *
 * **고리 모양 도안의 자다.** 꽃잎처럼 가운데를 두르고 도는 부위는 가로줄로 세면 잡히지
 * 않는다 — 한 높이에 꽃잎 둘이 함께 걸리고, 골은 그 사이 어디에도 나타나지 않는다.
 * 중심에서 각도를 주고 재면 꽃잎 끝과 골이 각각 제 각도에서 곧바로 읽힌다.
 *
 * 각도는 수학 관례(0° = 오른쪽, 반시계)로 준다 — 무대 y는 아래로 자라므로 화면에서는
 * 시계 방향으로 보인다.
 */
export const radiusAt = (
  polygon: readonly StagePoint[],
  centre: StagePoint,
  degrees: number,
): number => {
  const angle = (degrees * Math.PI) / 180
  const dx = Math.cos(angle)
  const dy = -Math.sin(angle)

  let farthest = 0
  for (let i = 1; i < polygon.length; i += 1) {
    const a = polygon[i - 1]
    const b = polygon[i]
    const ex = b.x - a.x
    const ey = b.y - a.y
    const denominator = dx * ey - dy * ex
    if (Math.abs(denominator) < 1e-9) continue

    const along = ((a.x - centre.x) * ey - (a.y - centre.y) * ex) / denominator
    const across =
      Math.abs(ex) > Math.abs(ey)
        ? (centre.x + dx * along - a.x) / ex
        : (centre.y + dy * along - a.y) / ey
    if (along > 0 && across >= 0 && across <= 1) farthest = Math.max(farthest, along)
  }
  return farthest
}

/** 세로로 흐르는 획이 어떤 높이에서 지나는 x — 코 모서리 사이의 폭을 재는 자. */
export const strokeXAt = (d: string, y: number): number => {
  const points = samplePath(d)
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]
    const b = points[i]
    if (a.y > y !== b.y > y) return a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)
  }
  return NaN
}

/** 두 폴리라인 사이의 최단 거리 — 획끼리의 간격을 재는 데 쓴다. */
export const gapBetween = (
  one: readonly StagePoint[],
  other: readonly StagePoint[],
): number => {
  let nearest = Infinity
  for (const point of one) {
    const distance = distanceToPolyline(point, other)
    if (distance < nearest) nearest = distance
  }
  return nearest
}
