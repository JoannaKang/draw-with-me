import { describe, expect, it } from 'vitest'

import {
  SCENE_QUIET_MS,
  SCENE_WAKE_QUIET_MS,
  SCENE_WAKE_WATCH_MS,
  revealThreshold,
  sceneFinishThreshold,
  sceneFinishWaitLeft,
  sceneWakeWaitLeft,
} from '../reveal'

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

/**
 * 조용한 손 대기 (scene-reveal §5.2 시작 시점 · 오너 실기기 관찰).
 *
 * 임계에 닿았다고 마무리가 시작되지 않는다 — **마지막 획에서 손이 쉰 시간**만이 마무리를
 * 연다. 긁는 중에 주인공이 열리면 아이에게 그것은 "내가 안 긁은 자리가 갑자기 하얘졌다"이고,
 * 그 순간 놀이는 아이의 것이 아니게 된다.
 */
describe('sceneFinishWaitLeft', () => {
  it('막 그은 손에게는 대기 시간이 전부 남아 있다', () => {
    expect(sceneFinishWaitLeft(0)).toBe(SCENE_QUIET_MS)
  })

  it('쉰 만큼 줄어든다 — 획이 이어지면 호출자가 0부터 다시 잰다', () => {
    expect(sceneFinishWaitLeft(500)).toBe(SCENE_QUIET_MS - 500)
    expect(sceneFinishWaitLeft(SCENE_QUIET_MS - 1)).toBe(1)
  })

  it('손이 그만큼 쉬면 0 — 그때 비로소 마무리가 열린다', () => {
    expect(sceneFinishWaitLeft(SCENE_QUIET_MS)).toBe(0)
    expect(sceneFinishWaitLeft(60_000)).toBe(0)
  })

  it('말이 안 되는 시계는 방금 그은 손으로 읽는다 — 손을 뺏는 쪽으로 기울지 않는다', () => {
    expect(sceneFinishWaitLeft(-500)).toBe(SCENE_QUIET_MS)
    expect(sceneFinishWaitLeft(Number.NaN)).toBe(SCENE_QUIET_MS)
  })

  it('1.5초다 — 한 획과 다음 획 사이보다 길다 (§5.2)', () => {
    expect(SCENE_QUIET_MS).toBe(1500)
  })
})

/**
 * 주인공이 스스로 깨어나는 시각 (scene-reveal §5.5 개정 — 문 B안, 오너 승인 2026-10-13).
 *
 * 깨어나는 시각 = `max(드러남 + 6초, 마지막 입력 + 8초)`. 마지막 입력은 **드러난 뒤의**
 * 손이다 — 아이가 계속 칠하는 동안에는 오지 않고, 손이 멈춘 뒤에만 온다. S5 → 다음 종이의
 * 자동 진행(`useAutoNextPaper`)과 같은 문법이라 아이에게 새로 배울 것이 없다.
 */
describe('sceneWakeWaitLeft', () => {
  it('드러난 순간에는 지켜보는 시간이 전부 남아 있다', () => {
    expect(sceneWakeWaitLeft(0, null)).toBe(SCENE_WAKE_WATCH_MS)
  })

  it('손이 없으면 드러난 지 6초에 깨어난다', () => {
    expect(sceneWakeWaitLeft(SCENE_WAKE_WATCH_MS - 1, null)).toBe(1)
    expect(sceneWakeWaitLeft(SCENE_WAKE_WATCH_MS, null)).toBe(0)
    expect(sceneWakeWaitLeft(60_000, null)).toBe(0)
  })

  it('드러난 뒤에 긁으면 그 손에서 8초를 더 기다린다 — 늦은 쪽 하나', () => {
    /* 드러남 5초에 한 번 — 그 손 + 8초 = 드러남 13초. */
    expect(sceneWakeWaitLeft(5_000, 0)).toBe(SCENE_WAKE_QUIET_MS)
    expect(sceneWakeWaitLeft(12_999, 7_999)).toBe(1)
    expect(sceneWakeWaitLeft(13_000, 8_000)).toBe(0)
  })

  it('일찍 멈춘 손은 6초를 앞당기지 않는다', () => {
    /* 드러남 직후 한 번 긁고 멈췄다 — 손 + 8초가 드러남 + 6초보다 늦다. */
    expect(sceneWakeWaitLeft(1_000, 1_000)).toBe(SCENE_WAKE_QUIET_MS - 1_000)
    /* 손이 오래전에 멈췄어도 6초 전에는 오지 않는다. */
    expect(sceneWakeWaitLeft(3_000, 3_000 + SCENE_WAKE_QUIET_MS)).toBe(
      SCENE_WAKE_WATCH_MS - 3_000,
    )
  })

  it('말이 안 되는 시계는 방금으로 읽는다 — 손을 뺏는 쪽으로 기울지 않는다', () => {
    expect(sceneWakeWaitLeft(Number.NaN, null)).toBe(SCENE_WAKE_WATCH_MS)
    expect(sceneWakeWaitLeft(-500, null)).toBe(SCENE_WAKE_WATCH_MS)
    expect(sceneWakeWaitLeft(60_000, Number.NaN)).toBe(SCENE_WAKE_QUIET_MS)
    expect(sceneWakeWaitLeft(60_000, -500)).toBe(SCENE_WAKE_QUIET_MS)
  })

  it('6초와 8초다 — 다음 종이의 조용한 시계(8초)와 같은 손 박자', () => {
    expect(SCENE_WAKE_WATCH_MS).toBe(6_000)
    expect(SCENE_WAKE_QUIET_MS).toBe(8_000)
  })
})
