import { describe, expect, it } from 'vitest'

import { DINOSAUR_TRACING } from '../dinosaur'
import { GUIDE_WIDTH, STAGE_VIEWBOX } from '../../tracing'
import { polylineLength, samplePath } from '../../../tracing/centreline'

/**
 * The plan contract is checked by a person at drawing time (decision 025 /
 * D-30) — this file only catches the parts a person cannot eyeball: a stroke
 * that quietly got too short, a stroke that slid off the stage, an anchor index
 * left pointing at nothing. Shape is not testable and is not tested.
 *
 * The centre line is walked by `lib/tracing/centreline` — the same walk the
 * judgement engine measures against, so what this file checks is what the
 * engine will see (jsdom has no `getTotalLength`).
 */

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
