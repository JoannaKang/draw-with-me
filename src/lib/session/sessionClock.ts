/**
 * The session clock as pure data plus pure functions (flows §5.5).
 *
 * Every reader takes `now` as an argument and derives the answer from the wall
 * clock. flows §10.3: a `setInterval` tally drifts once iPadOS Safari throttles
 * a backgrounded tab, so nothing here accumulates ticks — coming back from the
 * home screen produces the right value from this one recomputation.
 *
 * Invalid transitions are no-ops, never throws: the no-failure principle
 * (PRD 4.2 · CLAUDE.md rule 4) applies to the code layer too.
 */

export type SessionPhase =
  | 'preview'
  | 'running'
  | 'paused'
  | 'nearEnd'
  | 'wrapUp'
  | 'ended'

export type SessionState = {
  /** The length the guardian agreed to, in milliseconds. */
  durationMs: number
  /** Wall clock epoch ms of the start hold, or null while still in preview. */
  startedAt: number | null
  /** Wall clock epoch ms of the current pause, or null while running. */
  pausedAt: number | null
  /** Pause time already served, for the S6 summary (flows §5.4). */
  pausedTotalMs: number
  /** How many times the guardian paused, for the S6 summary. */
  pauseCount: number
}

const NEAR_END_MS = 60_000
const WRAP_UP_MS = 10_000

export function createSession(durationMs: number): SessionState {
  return {
    durationMs,
    startedAt: null,
    pausedAt: null,
    pausedTotalMs: 0,
    pauseCount: 0,
  }
}

/** Active time only — pauses are subtracted, past and present. */
export function elapsedMs(state: SessionState, now: number): number {
  if (state.startedAt === null) return 0

  const until = state.pausedAt ?? now
  return Math.max(0, until - state.startedAt - state.pausedTotalMs)
}

/** Never negative: the crayon stops at zero length rather than inverting. */
export function remainingMs(state: SessionState, now: number): number {
  return Math.max(0, state.durationMs - elapsedMs(state, now))
}

/** 0..1 of the session still to go — the crayon's length (flows §4.1). */
export function remainingFraction(state: SessionState, now: number): number {
  if (state.durationMs <= 0) return 0
  return remainingMs(state, now) / state.durationMs
}

/** The last 20%, where the crayon drifts warm (flows §4.2). */
export function isWarmPhase(state: SessionState, now: number): boolean {
  if (state.startedAt === null) return false
  return remainingFraction(state, now) <= 0.2
}

export function phaseOf(state: SessionState, now: number): SessionPhase {
  if (state.startedAt === null) return 'preview'
  if (state.pausedAt !== null) return 'paused'

  const remaining = remainingMs(state, now)
  if (remaining <= 0) return 'ended'
  if (remaining <= WRAP_UP_MS) return 'wrapUp'
  if (remaining <= NEAR_END_MS) return 'nearEnd'
  return 'running'
}

export function start(state: SessionState, now: number): SessionState {
  if (phaseOf(state, now) !== 'preview') return state
  return { ...state, startedAt: now }
}

export function pause(state: SessionState, now: number): SessionState {
  const phase = phaseOf(state, now)
  if (phase !== 'running' && phase !== 'nearEnd' && phase !== 'wrapUp') {
    return state
  }
  return { ...state, pausedAt: now, pauseCount: state.pauseCount + 1 }
}

export function resume(state: SessionState, now: number): SessionState {
  if (state.pausedAt === null || phaseOf(state, now) !== 'paused') return state

  const served = Math.max(0, now - state.pausedAt)
  return {
    ...state,
    pausedAt: null,
    pausedTotalMs: state.pausedTotalMs + served,
  }
}
