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

import { MS_PER_MINUTE } from './durations'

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
/** The share of the session over which the crayon drifts warm (flows §4.2). */
const WARM_FRACTION = 0.2

/** The three beats of the closing count share the wrap-up window evenly. */
export type WrapUpBeat = 'three' | 'two' | 'one'
const BEATS: readonly WrapUpBeat[] = ['one', 'two', 'three']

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
  return remainingFraction(state, now) <= WARM_FRACTION
}

/**
 * 0..1 along the olive → vintage red crossing (decision 033).
 *
 * Continuous by construction: 0 for the first 80% of the session, then climbing
 * to 1 at the very end. Nothing steps at the 20% mark, because a colour that
 * jumps reads as a warning and we do not make warnings (PRD 4.2).
 */
export function warmth(state: SessionState, now: number): number {
  const overshoot = WARM_FRACTION - remainingFraction(state, now)
  if (overshoot <= 0) return 0
  return Math.min(1, overshoot / WARM_FRACTION)
}

/**
 * Whole minutes left for the guardian strip, rounded up (flows §4.1).
 *
 * Up, not down: at 14 minutes 59 seconds a guardian who has only just started
 * should not read "14" and feel a minute was taken. Only a spent session says 0.
 */
export function remainingMinutes(state: SessionState, now: number): number {
  return Math.ceil(remainingMs(state, now) / MS_PER_MINUTE)
}

/**
 * Which of "three · two · one" the last ten seconds is on, or null outside it.
 *
 * The window splits into three equal beats, so at whole seconds the count reads
 * 10..7 three, 6..4 two, 3..1 one. A paused session counts nothing — its crayon
 * is standing still, so the beats stand still with it.
 */
export function wrapUpBeat(state: SessionState, now: number): WrapUpBeat | null {
  if (phaseOf(state, now) !== 'wrapUp') return null

  const beatMs = WRAP_UP_MS / BEATS.length
  const index = Math.min(BEATS.length - 1, Math.ceil(remainingMs(state, now) / beatMs) - 1)
  return BEATS[index]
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
