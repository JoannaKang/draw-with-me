import { describe, expect, it } from 'vitest'

import { revealThreshold, sceneFinishThreshold } from '../reveal'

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

/**
 * 주인공 마무리의 임계 (scene-reveal §5.1 표).
 *
 * 0~60초 {0.5, 0.35} · 60~180초 선형 하강 · 180초~ {0.25, 0.18}. **드러남 자체에는
 * 임계가 없다** — 이 수가 정하는 것은 마무리·이름표·문의 리듬뿐이다.
 */
describe('sceneFinishThreshold', () => {
  it('채움 루프보다 낮게 연다 — 형태를 선화가 보증한다 (§5.1)', () => {
    expect(sceneFinishThreshold(0)).toEqual({ inside: 0.5, overall: 0.35 })
    expect(sceneFinishThreshold(60_000)).toEqual({ inside: 0.5, overall: 0.35 })

    const opening = sceneFinishThreshold(0)
    const filling = revealThreshold(0)
    expect(opening.inside).toBeLessThan(filling.inside)
    expect(opening.overall).toBeLessThan(filling.overall)
  })

  it('3분에 걸쳐 25/18까지 내려온다', () => {
    const half = sceneFinishThreshold(120_000)
    expect(half.inside).toBeCloseTo(0.375, 10)
    expect(half.overall).toBeCloseTo(0.265, 10)

    expect(sceneFinishThreshold(180_000).inside).toBeCloseTo(0.25, 10)
    expect(sceneFinishThreshold(180_000).overall).toBeCloseTo(0.18, 10)
    expect(sceneFinishThreshold(600_000)).toEqual({ inside: 0.25, overall: 0.18 })
  })

  it('올라가지 않는다 — 오래 긁은 아이에게 더 어려워지지 않는다', () => {
    let previous = sceneFinishThreshold(0)
    for (let ms = 0; ms <= 240_000; ms += 5_000) {
      const now = sceneFinishThreshold(ms)
      expect(now.inside).toBeLessThanOrEqual(previous.inside)
      expect(now.overall).toBeLessThanOrEqual(previous.overall)
      previous = now
    }
  })

  it('시작하지 않은 시계도, 말이 안 되는 시계도 0으로 읽는다', () => {
    expect(sceneFinishThreshold(-5_000)).toEqual({ inside: 0.5, overall: 0.35 })
    expect(sceneFinishThreshold(Number.NaN)).toEqual({ inside: 0.5, overall: 0.35 })
  })
})
