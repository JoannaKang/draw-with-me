import { describe, expect, it } from 'vitest'

import {
  cumulativeLengths,
  distanceToSegment,
  polylineLength,
  samplePath,
  type StagePoint,
} from '../centreline'
import { DINOSAUR_TRACING } from '../../subjects/tracingArt/dinosaur'
import { GUIDE_WIDTH } from '../../subjects/tracing'

/** A bezier is evaluated in floating point, so the spacing limit is met to within this. */
const EPSILON = 1e-6

/** 이웃한 샘플 사이 최대 간격 — 판정 해상도의 기준. */
const widestGap = (points: readonly StagePoint[]) =>
  points.reduce(
    (widest, point, index) =>
      index === 0
        ? 0
        : Math.max(widest, Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y)),
    0,
  )

describe('samplePath', () => {
  it('walks a cubic from its M point to its last control point', () => {
    const points = samplePath('M 200 500 C 400 500 600 500 800 500')

    expect(points[0]).toEqual({ x: 200, y: 500 })
    expect(points[points.length - 1]).toEqual({ x: 800, y: 500 })
  })

  it('samples at least every quarter guide width', () => {
    for (const stroke of DINOSAUR_TRACING.strokes) {
      expect(widestGap(samplePath(stroke.d))).toBeLessThanOrEqual(GUIDE_WIDTH / 4 + EPSILON)
    }
  })

  it('keeps a straight cubic straight', () => {
    // Control points at the thirds elevate a straight line to a cubic exactly,
    // which is what the synthetic judgement fixtures rely on.
    for (const { x, y } of samplePath('M 200 500 C 400 500 600 500 800 500')) {
      expect(y).toBeCloseTo(500, 6)
      expect(x).toBeGreaterThanOrEqual(200 - EPSILON)
      expect(x).toBeLessThanOrEqual(800 + EPSILON)
    }
  })

  it('carries the pen on through several curves', () => {
    const points = samplePath('M 0 0 C 100 0 200 0 300 0 C 400 0 500 0 600 0')

    expect(points[points.length - 1]).toEqual({ x: 600, y: 0 })
    expect(widestGap(points)).toBeLessThanOrEqual(GUIDE_WIDTH / 4 + EPSILON)
  })

  it('returns nothing rather than throwing on paths it cannot read', () => {
    expect(samplePath('')).toEqual([])
    expect(samplePath('   ')).toEqual([])
    expect(samplePath('C 100 0 200 0 300 0')).toEqual([])
    expect(samplePath('M')).toEqual([])
    expect(samplePath('M 10')).toEqual([])
    expect(samplePath('Z')).toEqual([])
  })

  it('never emits a point that is not a number', () => {
    const points = [
      ...samplePath('M nope 500 C 400 500 600 500 800 500'),
      ...samplePath('M 200 500 C 400 500 600 500 800 nope'),
      ...samplePath('M 200 500 C 400 500 600 500 800 Infinity'),
    ]

    for (const { x, y } of points) {
      expect(Number.isFinite(x)).toBe(true)
      expect(Number.isFinite(y)).toBe(true)
    }
  })

  it('stays bounded on absurd coordinates', () => {
    const points = samplePath('M 0 0 C 1e12 0 2e12 0 3e12 0')

    expect(points.length).toBeLessThanOrEqual(2048)
    expect(points.length).toBeGreaterThan(1)
  })
})

describe('polylineLength', () => {
  it('adds the segments up', () => {
    expect(polylineLength([{ x: 0, y: 0 }, { x: 300, y: 400 }, { x: 300, y: 400 }])).toBe(500)
  })

  it('is zero for a polyline that goes nowhere', () => {
    expect(polylineLength([])).toBe(0)
    expect(polylineLength([{ x: 5, y: 5 }])).toBe(0)
  })
})

describe('cumulativeLengths', () => {
  it('gives the distance travelled by each point', () => {
    expect(
      cumulativeLengths([{ x: 0, y: 0 }, { x: 30, y: 40 }, { x: 30, y: 140 }]),
    ).toEqual([0, 50, 150])
  })
})

describe('distanceToSegment', () => {
  const a = { x: 0, y: 0 }
  const b = { x: 100, y: 0 }

  it('measures perpendicular distance inside the segment', () => {
    expect(distanceToSegment({ x: 50, y: 30 }, a, b)).toBe(30)
  })

  it('measures to the end point beyond the segment — the round cap', () => {
    expect(distanceToSegment({ x: 140, y: 0 }, a, b)).toBe(40)
    expect(distanceToSegment({ x: -30, y: 0 }, a, b)).toBe(30)
  })

  it('handles a segment of no length', () => {
    expect(distanceToSegment({ x: 3, y: 4 }, a, a)).toBe(5)
  })
})
