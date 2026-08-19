/**
 * Centre lines as plain geometry (play-loop §5.1 · decision 039).
 *
 * A tracing stroke is an SVG path on the artwork stage, but judging a stroke
 * means asking "how close did the child's line come to this one", and that
 * question is far easier to answer against a list of points than against a
 * bezier. So every stroke is walked once, at construction time, into a
 * polyline; everything downstream — radii, coverage, spans — is point maths.
 *
 * jsdom has no `getTotalLength`, and neither does a worker or a server render,
 * so the walk is done by hand here rather than borrowed from the DOM. This
 * module is the one place that knows how a path becomes points: the dinosaur
 * asset test and the judgement engine both come here for it.
 *
 * Nothing throws. A path the walker cannot read yields no points, and a stroke
 * with no points is simply a stroke nothing can be judged against — the
 * no-failure principle (PRD 4.2 · CLAUDE.md rule 4) reaches the geometry too.
 */

import { GUIDE_WIDTH } from '../subjects/tracing'

export type StagePoint = { readonly x: number; readonly y: number }

/**
 * 샘플 간격 상한 — 가이드 굵기의 1/4.
 *
 * Coverage is counted per sample, so the sample spacing is the resolution of
 * the judgement. A quarter of W keeps that resolution six times finer than the
 * default allowance radius (1.5 W), which is well inside the slack the 65%
 * threshold leaves (play-loop §5.2).
 */
const MAX_SAMPLE_SPACING = GUIDE_WIDTH / 4

/**
 * A ceiling on the samples one curve may produce.
 *
 * Only absurd input can reach it — a stroke the length of the stage needs about
 * sixty. It exists so a mistyped coordinate costs a coarse curve instead of a
 * frozen tab.
 */
const MAX_STEPS_PER_CURVE = 512

const cubicAt = (
  p0: StagePoint,
  p1: StagePoint,
  p2: StagePoint,
  p3: StagePoint,
  t: number,
): StagePoint => {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  }
}

/**
 * path d(`M` + `C`만)를 중심선 폴리라인으로.
 *
 * The step count comes from the curve's speed limit: a cubic's derivative is
 * bounded by three times its longest control leg, so a step of 1/steps can
 * never move further than that bound divided by `steps`. Dividing the whole
 * control polygon instead would be wrong — a cubic does not travel at a
 * constant speed, and the fast half of a lopsided curve would come out coarser
 * than the limit allows.
 */
export function samplePath(d: string): readonly StagePoint[] {
  const points: StagePoint[] = []
  if (typeof d !== 'string') return points

  let current: StagePoint | null = null

  for (const [, command, rest] of d.matchAll(/([MC])([^MC]*)/g)) {
    const args = rest
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)

    // One unreadable number spoils the whole command: half a curve drawn from
    // the readable half would be a wrong centre line, and a missing one is at
    // least honestly missing.
    if (!args.every((value) => Number.isFinite(value))) continue

    if (command === 'M') {
      if (args.length < 2) continue
      current = { x: args[0], y: args[1] }
      points.push(current)
      continue
    }

    for (let i = 0; i + 5 < args.length; i += 6) {
      // A curve with no pen position — the path never opened with M.
      if (!current) break

      const p1 = { x: args[i], y: args[i + 1] }
      const p2 = { x: args[i + 2], y: args[i + 3] }
      const p3 = { x: args[i + 4], y: args[i + 5] }

      const speedBound =
        3 *
        Math.max(
          Math.hypot(p1.x - current.x, p1.y - current.y),
          Math.hypot(p2.x - p1.x, p2.y - p1.y),
          Math.hypot(p3.x - p2.x, p3.y - p2.y),
        )
      const steps = Math.min(
        MAX_STEPS_PER_CURVE,
        Math.max(1, Math.ceil(speedBound / MAX_SAMPLE_SPACING)),
      )

      for (let step = 1; step <= steps; step += 1) {
        points.push(cubicAt(current, p1, p2, p3, step / steps))
      }
      current = p3
    }
  }

  return points
}

/** 폴리라인의 전체 길이. */
export function polylineLength(points: readonly StagePoint[]): number {
  let total = 0
  for (let i = 1; i < points.length; i += 1) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  return total
}

/** 각 점까지 걸어온 거리. `points`와 같은 길이, 첫 값은 0. */
export function cumulativeLengths(points: readonly StagePoint[]): readonly number[] {
  const lengths: number[] = []
  let travelled = 0

  for (let i = 0; i < points.length; i += 1) {
    if (i > 0) {
      travelled += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
    }
    lengths.push(travelled)
  }

  return lengths
}

/**
 * 점에서 선분까지의 최단 거리.
 *
 * Measuring to the segment rather than to the infinite line is what gives every
 * stroke end its round cap (play-loop §5.1, "획의 끝"): a child who runs a
 * little past the end is still measured against the end point itself.
 */
export function distanceToSegment(point: StagePoint, a: StagePoint, b: StagePoint): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSquared = dx * dx + dy * dy

  if (lengthSquared === 0) return Math.hypot(point.x - a.x, point.y - a.y)

  const t = Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared))
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy))
}

/** 점에서 폴리라인까지의 최단 거리. 점이 없으면 `Infinity`. */
export function distanceToPolyline(point: StagePoint, points: readonly StagePoint[]): number {
  if (points.length === 0) return Infinity
  if (points.length === 1) return Math.hypot(point.x - points[0].x, point.y - points[0].y)

  let nearest = Infinity
  for (let i = 1; i < points.length; i += 1) {
    const distance = distanceToSegment(point, points[i - 1], points[i])
    if (distance < nearest) nearest = distance
  }
  return nearest
}
