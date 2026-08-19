import { describe, expect, it } from 'vitest'

import { DINOSAUR_TRACING } from '../dinosaur'
import { GUIDE_WIDTH, STAGE_VIEWBOX } from '../../tracing'

/**
 * The plan contract is checked by a person at drawing time (decision 025 /
 * D-30) — this file only catches the parts a person cannot eyeball: a stroke
 * that quietly got too short, a stroke that slid off the stage, an anchor index
 * left pointing at nothing. Shape is not testable and is not tested.
 */

type Point = { x: number; y: number }

const cubicAt = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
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

/** jsdom has no `getTotalLength`, so the centre line is walked by hand. */
function samplePath(d: string, steps = 96): Point[] {
  const points: Point[] = []
  let current: Point | null = null

  for (const [, command, rest] of d.matchAll(/([MC])([^MC]*)/g)) {
    const args = rest.trim().split(/[\s,]+/).filter(Boolean).map(Number)

    if (command === 'M') {
      current = { x: args[0], y: args[1] }
      points.push(current)
      continue
    }

    for (let i = 0; i + 5 < args.length; i += 6) {
      const from = current
      if (!from) throw new Error(`path starts with ${command}, not M`)

      const p1 = { x: args[i], y: args[i + 1] }
      const p2 = { x: args[i + 2], y: args[i + 3] }
      const p3 = { x: args[i + 4], y: args[i + 5] }
      for (let step = 1; step <= steps; step += 1) {
        points.push(cubicAt(from, p1, p2, p3, step / steps))
      }
      current = p3
    }
  }

  return points
}

const polylineLength = (points: Point[]) =>
  points.reduce(
    (total, point, index) =>
      index === 0
        ? 0
        : total + Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y),
    0,
  )

describe('dinosaur tracing art', () => {
  const { strokes, anchor, theme } = DINOSAUR_TRACING

  it('belongs to the dinosaur theme', () => {
    expect(theme).toBe('dinosaur')
  })

  it('has three to five strokes (도안 계약 1항)', () => {
    expect(strokes.length).toBeGreaterThanOrEqual(3)
    expect(strokes.length).toBeLessThanOrEqual(5)
  })

  it('points its anchor at a stroke that exists (play-loop §9.1 요구 4)', () => {
    expect(Number.isInteger(anchor)).toBe(true)
    expect(anchor).toBeGreaterThanOrEqual(0)
    expect(anchor).toBeLessThan(strokes.length)
  })

  it('gives every stroke a centre line with a direction (요구 2·3)', () => {
    for (const stroke of strokes) {
      expect(stroke.d.trim()).not.toBe('')
      expect(stroke.d.trim().startsWith('M')).toBe(true)
      expect(samplePath(stroke.d).length).toBeGreaterThan(1)
    }
  })

  it('keeps every stroke past the minimum length (도안 계약 4항)', () => {
    // A quarter of the stage's short side — the arm-sized line PRD 2장 asks for.
    const minimum = STAGE_VIEWBOX.height * 0.25

    for (const stroke of strokes) {
      expect(polylineLength(samplePath(stroke.d))).toBeGreaterThanOrEqual(minimum)
    }
  })

  it('draws the whole guide band inside the stage (요구 8)', () => {
    // The band is W wide, so the centre line has to stay half a W in from the edge.
    const inset = GUIDE_WIDTH / 2

    for (const stroke of strokes) {
      for (const { x, y } of samplePath(stroke.d)) {
        expect(x).toBeGreaterThanOrEqual(inset)
        expect(x).toBeLessThanOrEqual(STAGE_VIEWBOX.width - inset)
        expect(y).toBeGreaterThanOrEqual(inset)
        expect(y).toBeLessThanOrEqual(STAGE_VIEWBOX.height - inset)
      }
    }
  })
})
