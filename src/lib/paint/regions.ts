/**
 * 색칠 영역 판정 — 순수 기하 (play-loop §6.2 · §6.5).
 *
 * "이 점이 어느 영역 안인가"가 S4의 유일한 판정이고, 그 답은 DOM에게 묻지 않는다.
 * `isPointInFill` would tie the judgement to a rendered element and to a browser;
 * walking the asset's path into a ring and asking a ray about it is the same
 * answer in jsdom, on a worker and on the iPad, and it is the answer the tests
 * can name coordinates for.
 *
 * 경계는 안쪽이다. A touch that lands exactly on the edge of an area fills it —
 * ties go to the child, the way decision 040 settled them for the tracing
 * judgement (PRD 4.2). Generosity here costs nothing: the areas are drawn a
 * little larger than the outline to begin with (§9.2 요구 4).
 *
 * Nothing throws. A path the walker cannot read yields no polygon, and a region
 * with no polygon is simply one that never claims a touch (CLAUDE.md 규칙 4).
 */

import { distanceToSegment, samplePath, type StagePoint } from '../tracing/centreline'
import type { ColouringRegion } from '../subjects/colouring'

/**
 * 경계 위 판정의 부동소수 여유 — 무대 단위 (결정 040과 같은 값).
 *
 * A stage unit is about a twentieth of a millimetre on the target device, so
 * this is far below anything a hand can aim at; it exists so a point that is
 * arithmetically on an edge does not fall out of the area on the last bit of a
 * bezier evaluation.
 */
const EDGE_SLACK = 1e-6

/** 영역 하나의 폴리곤. slug는 자산이 준 그대로다 (§9.2 요구 1). */
export type RegionShape = {
  readonly slug: string
  readonly polygon: readonly StagePoint[]
  /**
   * 번짐이 영역 끝까지 닿는 데 필요한 반경 — 경계상자의 대각선 (§6.2 2항).
   *
   * The bloom is a circle grown from wherever the crayon landed, and it has to
   * reach the far end of the area within the 0.3~0.5s the design gives it — no
   * later, or a child sees the colour still creeping after they moved on, and no
   * sooner, or the spread is a click rather than a spread. Any point inside the
   * box is within one diagonal of every other point in it.
   */
  readonly reach: number
}

/**
 * 영역 path를 닫힌 폴리곤으로 (§9.2 요구 2).
 *
 * `samplePath` reads `M` and `C`, which is what the assets are drawn with, and
 * it stops at anything else — so `Z` is taken off first and the ring is closed
 * here instead, by walking back to where the path started. A path that was
 * never closed gets closed too: an area with a gap in its edge would leak, and
 * an area that leaks is one a child can tap without anything happening (§2.1).
 */
export function regionPolygon(d: string): readonly StagePoint[] {
  const points = samplePath(typeof d === 'string' ? d.replace(/[Zz]/g, '') : '')
  if (points.length < 3) return []

  const first = points[0]
  const last = points[points.length - 1]
  if (first.x === last.x && first.y === last.y) return points

  return [...points, first]
}

function reachOf(polygon: readonly StagePoint[]): number {
  if (polygon.length === 0) return 0

  const xs = polygon.map((point) => point.x)
  const ys = polygon.map((point) => point.y)
  return Math.hypot(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  )
}

export function regionShapes(regions: readonly ColouringRegion[]): readonly RegionShape[] {
  return regions.map((region) => {
    const polygon = regionPolygon(region.d)
    return { slug: region.slug, polygon, reach: reachOf(polygon) }
  })
}

/**
 * 점이 폴리곤 안인가 — 반직선 교차 수 (짝수/홀수).
 *
 * The ring is a single closed loop, so there is no hole to reason about: every
 * point the loop encloses is inside, concave stretches included. The boundary is
 * tested first and separately, because a ray grazing a vertex is exactly the
 * case parity gets wrong, and it is also the case a child's touch lands in most
 * often — right on the line they drew.
 */
export function pointInPolygon(point: StagePoint, polygon: readonly StagePoint[]): boolean {
  if (polygon.length < 3) return false
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false

  for (let i = 1; i < polygon.length; i += 1) {
    if (distanceToSegment(point, polygon[i - 1], polygon[i]) <= EDGE_SLACK) return true
  }

  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i]
    const b = polygon[j]
    if (a.y > point.y === b.y > point.y) continue

    const crossing = a.x + ((point.y - a.y) / (b.y - a.y)) * (b.x - a.x)
    if (point.x < crossing) inside = !inside
  }

  return inside
}

/**
 * 크레용이 닿은 영역의 slug, 없으면 `null`.
 *
 * `null` is not a failure — it is the bare paper, where the mark stays a mark
 * (§6.5 마지막 두 행). Areas are asked in the order the asset lists them, so an
 * overlap resolves the same way every time; a two-year-old learns cause and
 * effect from repetition, and a boundary that decided differently each touch
 * would take that away.
 */
export function regionAt(
  shapes: readonly RegionShape[],
  point: StagePoint,
): string | null {
  for (const shape of shapes) {
    if (pointInPolygon(point, shape.polygon)) return shape.slug
  }
  return null
}
