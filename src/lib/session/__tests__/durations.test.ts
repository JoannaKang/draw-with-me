import { describe, expect, it } from 'vitest'

import {
  DEFAULT_MINUTES,
  MAX_MINUTES,
  MIN_MINUTES,
  PRESET_MINUTES,
  STEP_MINUTES,
  clampCustomMinutes,
} from '../durations'

describe('preset durations', () => {
  it('offers the five presets in ascending order with 15 as the default', () => {
    expect(PRESET_MINUTES).toEqual([5, 10, 15, 20, 30])
    expect(DEFAULT_MINUTES).toBe(15)
    expect(PRESET_MINUTES).toContain(DEFAULT_MINUTES)
  })

  it('keeps every preset inside the custom range', () => {
    for (const minutes of PRESET_MINUTES) {
      expect(clampCustomMinutes(minutes)).toBe(minutes)
    }
  })
})

describe('clampCustomMinutes', () => {
  it('holds the 5..60 range', () => {
    expect(MIN_MINUTES).toBe(5)
    expect(MAX_MINUTES).toBe(60)
    expect(STEP_MINUTES).toBe(5)
  })

  it('clamps below the minimum up to the minimum', () => {
    expect(clampCustomMinutes(4)).toBe(5)
    expect(clampCustomMinutes(0)).toBe(5)
    expect(clampCustomMinutes(-30)).toBe(5)
  })

  it('clamps above the maximum down to the maximum', () => {
    expect(clampCustomMinutes(63)).toBe(60)
    expect(clampCustomMinutes(999)).toBe(60)
  })

  it('snaps to the nearest 5-minute step, ties going up', () => {
    expect(clampCustomMinutes(12)).toBe(10)
    expect(clampCustomMinutes(13)).toBe(15)
    expect(clampCustomMinutes(12.5)).toBe(15)
    expect(clampCustomMinutes(17.4)).toBe(15)
  })

  it('falls back to the default rather than producing a broken value', () => {
    expect(clampCustomMinutes(Number.NaN)).toBe(DEFAULT_MINUTES)
    expect(clampCustomMinutes(Number.POSITIVE_INFINITY)).toBe(DEFAULT_MINUTES)
  })
})
