import { DEFAULT_MINUTES, clampCustomMinutes } from './durations'
import {
  createSession,
  pause,
  resume,
  start,
  type SessionState,
} from './sessionClock'

const MS_PER_MINUTE = 60_000

const INITIAL: SessionState = createSession(DEFAULT_MINUTES * MS_PER_MINUTE)

let current: SessionState = INITIAL
const listeners = new Set<() => void>()

function commit(next: SessionState) {
  // Reference equality is the signal: a no-op transition returns the same
  // object, so subscribers stay quiet and `getSnapshot` stays stable.
  if (next === current) return
  current = next
  for (const listener of listeners) listener()
}

/**
 * The session lives outside React, like the locale store (decision 004), so
 * `useSyncExternalStore` can read it without a setState-in-effect cascade.
 *
 * The snapshot holds only stored facts. Everything that changes as time passes
 * — phase, remaining length, warm phase — is derived by calling the pure
 * functions in `sessionClock` at render time; putting them in the snapshot
 * would make it unstable between reads. Memory only: no persistence yet.
 */
export const sessionStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  getSnapshot(): SessionState {
    return current
  },

  getServerSnapshot(): SessionState {
    return INITIAL
  },

  /** Preview only — the agreed length cannot move once the clock runs. */
  setDuration(minutes: number) {
    if (current.startedAt !== null) return

    const durationMs = clampCustomMinutes(minutes) * MS_PER_MINUTE
    if (durationMs === current.durationMs) return
    commit({ ...current, durationMs })
  },

  startSession(now: number = Date.now()) {
    commit(start(current, now))
  },

  pauseSession(now: number = Date.now()) {
    commit(pause(current, now))
  },

  resumeSession(now: number = Date.now()) {
    commit(resume(current, now))
  },

  /** Test seam: back to the preview default. */
  reset() {
    current = INITIAL
    for (const listener of listeners) listener()
  },
}
