import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_MINUTES } from '../durations'
import { phaseOf, remainingMs } from '../sessionClock'
import { sessionStore } from '../sessionStore'

const SECOND = 1_000
const MINUTE = 60 * SECOND
const T0 = 1_700_000_000_000

beforeEach(() => {
  sessionStore.reset()
})

describe('sessionStore snapshots', () => {
  it('starts in preview with the default duration', () => {
    const state = sessionStore.getSnapshot()

    expect(state.durationMs).toBe(DEFAULT_MINUTES * MINUTE)
    expect(phaseOf(state, T0)).toBe('preview')
  })

  it('serves the same preview state on the server', () => {
    expect(sessionStore.getServerSnapshot()).toEqual(sessionStore.getSnapshot())
  })

  it('keeps the snapshot referentially stable between reads', () => {
    expect(sessionStore.getSnapshot()).toBe(sessionStore.getSnapshot())
  })
})

describe('sessionStore actions', () => {
  it('notifies subscribers when the duration changes', () => {
    const listener = vi.fn()
    sessionStore.subscribe(listener)

    sessionStore.setDuration(30)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(sessionStore.getSnapshot().durationMs).toBe(30 * MINUTE)
  })

  it('snaps a custom duration into range', () => {
    sessionStore.setDuration(63)

    expect(sessionStore.getSnapshot().durationMs).toBe(60 * MINUTE)
  })

  it('stays silent and stable when nothing actually changes', () => {
    const listener = vi.fn()
    sessionStore.subscribe(listener)
    const before = sessionStore.getSnapshot()

    sessionStore.setDuration(DEFAULT_MINUTES)
    sessionStore.pauseSession(T0)
    sessionStore.resumeSession(T0)

    expect(listener).not.toHaveBeenCalled()
    expect(sessionStore.getSnapshot()).toBe(before)
  })

  it('runs, pauses and resumes the session', () => {
    sessionStore.setDuration(10)
    sessionStore.startSession(T0)
    expect(phaseOf(sessionStore.getSnapshot(), T0)).toBe('running')

    sessionStore.pauseSession(T0 + 2 * MINUTE)
    expect(phaseOf(sessionStore.getSnapshot(), T0 + 5 * MINUTE)).toBe('paused')

    sessionStore.resumeSession(T0 + 5 * MINUTE)
    const state = sessionStore.getSnapshot()
    expect(state.pauseCount).toBe(1)
    expect(state.pausedTotalMs).toBe(3 * MINUTE)
    expect(remainingMs(state, T0 + 5 * MINUTE)).toBe(8 * MINUTE)
  })

  it('leaves the duration alone once the session is running', () => {
    sessionStore.startSession(T0)

    sessionStore.setDuration(5)

    expect(sessionStore.getSnapshot().durationMs).toBe(DEFAULT_MINUTES * MINUTE)
  })

  it('defaults the transition time to the current wall clock', () => {
    vi.spyOn(Date, 'now').mockReturnValue(T0)

    sessionStore.startSession()

    expect(sessionStore.getSnapshot().startedAt).toBe(T0)
    vi.restoreAllMocks()
  })

  it('stops notifying an unsubscribed listener', () => {
    const listener = vi.fn()
    const unsubscribe = sessionStore.subscribe(listener)

    unsubscribe()
    sessionStore.setDuration(20)

    expect(listener).not.toHaveBeenCalled()
  })

  it('resets back to the preview default and notifies', () => {
    sessionStore.setDuration(30)
    sessionStore.startSession(T0)
    const listener = vi.fn()
    sessionStore.subscribe(listener)

    sessionStore.reset()

    expect(listener).toHaveBeenCalledTimes(1)
    expect(sessionStore.getSnapshot()).toEqual(sessionStore.getServerSnapshot())
  })
})
