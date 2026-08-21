import { describe, expect, it } from 'vitest'

import { revealThreshold } from '../reveal'

/**
 * 임계 하강 스케줄 (scratch-loop §6.1 표).
 *
 * 0~60초 {0.6, 0.4} · 60~180초 선형 하강 · 180초~ {0.3, 0.2}. 경계값이 전부다 —
 * 임계는 화면에 나타나지 않으므로 이 수가 맞는지 확인할 자리는 여기뿐이다.
 */
describe('revealThreshold', () => {
  it('holds the opening values for the first minute', () => {
    expect(revealThreshold(0)).toEqual({ inside: 0.6, overall: 0.4 })
    expect(revealThreshold(30_000)).toEqual({ inside: 0.6, overall: 0.4 })
    expect(revealThreshold(60_000)).toEqual({ inside: 0.6, overall: 0.4 })
  })

  it('comes down in a straight line between one and three minutes', () => {
    const half = revealThreshold(120_000)
    expect(half.inside).toBeCloseTo(0.45, 10)
    expect(half.overall).toBeCloseTo(0.3, 10)

    const quarter = revealThreshold(90_000)
    expect(quarter.inside).toBeCloseTo(0.525, 10)
    expect(quarter.overall).toBeCloseTo(0.35, 10)
  })

  it('settles at the floor from three minutes on', () => {
    expect(revealThreshold(180_000).inside).toBeCloseTo(0.3, 10)
    expect(revealThreshold(180_000).overall).toBeCloseTo(0.2, 10)
    expect(revealThreshold(600_000)).toEqual({ inside: 0.3, overall: 0.2 })
  })

  it('never rises — a longer wait is never a harder threshold', () => {
    let previous = revealThreshold(0)
    for (let ms = 0; ms <= 240_000; ms += 5_000) {
      const now = revealThreshold(ms)
      expect(now.inside).toBeLessThanOrEqual(previous.inside)
      expect(now.overall).toBeLessThanOrEqual(previous.overall)
      previous = now
    }
  })

  it('reads a clock that has not started, or one that makes no sense, as zero', () => {
    expect(revealThreshold(-5_000)).toEqual({ inside: 0.6, overall: 0.4 })
    expect(revealThreshold(Number.NaN)).toEqual({ inside: 0.6, overall: 0.4 })
  })
})
