import { describe, expect, it } from 'vitest'

import {
  createSession,
  elapsedMs,
  isWarmPhase,
  pause,
  phaseOf,
  remainingFraction,
  remainingMinutes,
  remainingMs,
  resume,
  start,
  warmth,
  wrapUpBeat,
} from '../sessionClock'

const SECOND = 1_000
const MINUTE = 60 * SECOND
/** An arbitrary but fixed wall clock origin — no test may read `Date.now()`. */
const T0 = 1_700_000_000_000

/** A 15-minute session that started at T0. */
function started() {
  return start(createSession(15 * MINUTE), T0)
}

describe('createSession', () => {
  it('starts in preview with the whole duration remaining', () => {
    const session = createSession(15 * MINUTE)

    expect(phaseOf(session, T0)).toBe('preview')
    expect(session.startedAt).toBeNull()
    expect(elapsedMs(session, T0)).toBe(0)
    expect(remainingMs(session, T0)).toBe(15 * MINUTE)
    expect(remainingFraction(session, T0)).toBe(1)
    expect(session.pausedTotalMs).toBe(0)
    expect(session.pauseCount).toBe(0)
  })
})

describe('start', () => {
  it('runs the clock from the given wall clock time', () => {
    const session = started()

    expect(phaseOf(session, T0)).toBe('running')
    expect(remainingMs(session, T0 + 60 * SECOND)).toBe(14 * MINUTE)
    expect(elapsedMs(session, T0 + 60 * SECOND)).toBe(60 * SECOND)
    expect(remainingFraction(session, T0 + 3 * MINUTE)).toBeCloseTo(0.8, 10)
  })

  it('ignores a second start', () => {
    const session = started()

    expect(start(session, T0 + MINUTE)).toBe(session)
  })
})

describe('phaseOf', () => {
  it('walks running → nearEnd → wrapUp → ended by remaining time', () => {
    const session = started()
    const at = (remaining: number) => T0 + 15 * MINUTE - remaining

    expect(phaseOf(session, at(61 * SECOND))).toBe('running')
    expect(phaseOf(session, at(60 * SECOND))).toBe('nearEnd')
    expect(phaseOf(session, at(11 * SECOND))).toBe('nearEnd')
    expect(phaseOf(session, at(10 * SECOND))).toBe('wrapUp')
    expect(phaseOf(session, at(1))).toBe('wrapUp')
    expect(phaseOf(session, at(0))).toBe('ended')
    expect(phaseOf(session, at(-5 * MINUTE))).toBe('ended')
  })

  it('never reports negative remaining time', () => {
    const session = started()

    expect(remainingMs(session, T0 + 20 * MINUTE)).toBe(0)
    expect(remainingFraction(session, T0 + 20 * MINUTE)).toBe(0)
  })
})

describe('isWarmPhase', () => {
  it('turns on at the last 20% and stays on to the end', () => {
    const session = started()
    const at = (remaining: number) => T0 + 15 * MINUTE - remaining

    expect(isWarmPhase(session, at(3 * MINUTE + SECOND))).toBe(false)
    expect(isWarmPhase(session, at(3 * MINUTE))).toBe(true)
    expect(isWarmPhase(session, at(0))).toBe(true)
  })

  it('is off during preview', () => {
    expect(isWarmPhase(createSession(5 * MINUTE), T0)).toBe(false)
  })
})

describe('warmth', () => {
  // Decision 033: the crayon crosses from olive to vintage red across the whole
  // last 20%, so no single tick is the moment the colour changes.
  it('stays cold until the last 20% and then climbs to 1', () => {
    const session = started()
    const at = (remaining: number) => T0 + 15 * MINUTE - remaining

    expect(warmth(session, at(15 * MINUTE))).toBe(0)
    expect(warmth(session, at(4.5 * MINUTE))).toBe(0) // fraction 0.3
    expect(warmth(session, at(3 * MINUTE))).toBe(0) // fraction 0.2 — the edge
    expect(warmth(session, at(1.5 * MINUTE))).toBeCloseTo(0.5, 10) // fraction 0.1
    expect(warmth(session, at(0))).toBe(1)
  })

  it('never leaves 0..1, even past the end', () => {
    const session = started()

    expect(warmth(session, T0 + 30 * MINUTE)).toBe(1)
    expect(warmth(createSession(5 * MINUTE), T0)).toBe(0)
  })
})

describe('remainingMinutes', () => {
  // Rounding up: at 14:59 a guardian who has just started should not be told
  // "14 minutes" — the figure is generous, never short (flows §4.1).
  it('rounds up so a part-minute still counts', () => {
    const session = started()

    expect(remainingMinutes(session, T0)).toBe(15)
    expect(remainingMinutes(session, T0 + SECOND)).toBe(15)
    expect(remainingMinutes(session, T0 + 30 * SECOND)).toBe(15)
    expect(remainingMinutes(session, T0 + MINUTE)).toBe(14)
    expect(remainingMinutes(session, T0 + 7.5 * MINUTE)).toBe(8)
    expect(remainingMinutes(session, T0 + 15 * MINUTE)).toBe(0)
    expect(remainingMinutes(session, T0 + 20 * MINUTE)).toBe(0)
  })
})

describe('wrapUpBeat', () => {
  // The last ten seconds split into three equal beats (flows §4.3).
  it('counts three, two, one across the last ten seconds', () => {
    const session = started()
    const at = (remaining: number) => T0 + 15 * MINUTE - remaining

    expect(wrapUpBeat(session, at(11 * SECOND))).toBeNull()
    expect(wrapUpBeat(session, at(10 * SECOND))).toBe('three')
    expect(wrapUpBeat(session, at(7 * SECOND))).toBe('three')
    expect(wrapUpBeat(session, at(6 * SECOND))).toBe('two')
    expect(wrapUpBeat(session, at(4 * SECOND))).toBe('two')
    expect(wrapUpBeat(session, at(3 * SECOND))).toBe('one')
    expect(wrapUpBeat(session, at(1))).toBe('one')
  })

  it('goes quiet outside the wrap-up window', () => {
    const session = started()

    expect(wrapUpBeat(session, T0)).toBeNull()
    expect(wrapUpBeat(session, T0 + 15 * MINUTE)).toBeNull()
    expect(wrapUpBeat(createSession(15 * MINUTE), T0)).toBeNull()
    expect(wrapUpBeat(pause(started(), T0 + 15 * MINUTE - 5 * SECOND), T0 + MINUTE)).toBeNull()
  })
})

describe('pause and resume', () => {
  it('freezes the remaining time while paused', () => {
    const paused = pause(started(), T0 + 5 * MINUTE)

    expect(phaseOf(paused, T0 + 5 * MINUTE)).toBe('paused')
    expect(remainingMs(paused, T0 + 5 * MINUTE)).toBe(10 * MINUTE)
    expect(remainingMs(paused, T0 + 45 * MINUTE)).toBe(10 * MINUTE)
    expect(elapsedMs(paused, T0 + 45 * MINUTE)).toBe(5 * MINUTE)
    expect(paused.pauseCount).toBe(1)
  })

  it('reads as paused even inside the nearEnd window', () => {
    const paused = pause(started(), T0 + 14 * MINUTE + 30 * SECOND)

    expect(phaseOf(paused, T0 + 14 * MINUTE + 30 * SECOND)).toBe('paused')
    expect(phaseOf(paused, T0 + 40 * MINUTE)).toBe('paused')
  })

  it('carries on from where it stopped and accumulates the pause', () => {
    const paused = pause(started(), T0 + 5 * MINUTE)
    const resumed = resume(paused, T0 + 8 * MINUTE)

    expect(resumed.pausedTotalMs).toBe(3 * MINUTE)
    expect(resumed.pauseCount).toBe(1)
    expect(phaseOf(resumed, T0 + 8 * MINUTE)).toBe('running')
    expect(remainingMs(resumed, T0 + 8 * MINUTE)).toBe(10 * MINUTE)
    expect(remainingMs(resumed, T0 + 9 * MINUTE)).toBe(9 * MINUTE)
  })

  it('sums repeated pauses and counts them', () => {
    let session = started()
    session = resume(pause(session, T0 + 1 * MINUTE), T0 + 3 * MINUTE)
    session = resume(pause(session, T0 + 4 * MINUTE), T0 + 5 * MINUTE)

    expect(session.pauseCount).toBe(2)
    expect(session.pausedTotalMs).toBe(3 * MINUTE)
    expect(elapsedMs(session, T0 + 5 * MINUTE)).toBe(2 * MINUTE)
    expect(remainingMs(session, T0 + 5 * MINUTE)).toBe(13 * MINUTE)
  })

  it('ignores transitions that do not apply', () => {
    const preview = createSession(15 * MINUTE)
    expect(pause(preview, T0)).toBe(preview)
    expect(resume(preview, T0)).toBe(preview)

    const running = started()
    expect(resume(running, T0 + MINUTE)).toBe(running)

    const paused = pause(running, T0 + MINUTE)
    expect(pause(paused, T0 + 2 * MINUTE)).toBe(paused)
  })

  it('ignores every transition once the session has ended', () => {
    const ended = started()
    const after = T0 + 16 * MINUTE

    expect(phaseOf(ended, after)).toBe('ended')
    expect(start(ended, after)).toBe(ended)
    expect(pause(ended, after)).toBe(ended)
    expect(resume(ended, after)).toBe(ended)
  })
})

describe('wall clock recalculation', () => {
  // flows §10.3: elapsed time is recomputed from the wall clock, never
  // accumulated by a ticker — iPadOS Safari throttles background tabs.
  it('stays exact across a long background jump', () => {
    const session = started()

    expect(remainingMs(session, T0 + 12 * MINUTE)).toBe(3 * MINUTE)
    expect(phaseOf(session, T0 + 14 * MINUTE + 30 * SECOND)).toBe('nearEnd')
    expect(phaseOf(session, T0 + 2 * 60 * MINUTE)).toBe('ended')
  })

  it('counts a background jump that happened while paused as pause time', () => {
    const paused = pause(started(), T0 + 2 * MINUTE)
    const resumed = resume(paused, T0 + 62 * MINUTE)

    expect(resumed.pausedTotalMs).toBe(60 * MINUTE)
    expect(remainingMs(resumed, T0 + 62 * MINUTE)).toBe(13 * MINUTE)
  })

  it('does not run backwards if the clock reports an earlier time', () => {
    const session = started()

    expect(elapsedMs(session, T0 - 5 * MINUTE)).toBe(0)
    expect(remainingMs(session, T0 - 5 * MINUTE)).toBe(15 * MINUTE)
  })
})
