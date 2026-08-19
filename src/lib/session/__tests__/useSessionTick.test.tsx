import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '../sessionStore'
import { TICK_MS, useSessionTick } from '../useSessionTick'

const SECOND = 1_000
const MINUTE = 60 * SECOND
const T0 = 1_700_000_000_000

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(T0)
  sessionStore.reset()
})

afterEach(() => {
  vi.useRealTimers()
})

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

describe('useSessionTick', () => {
  it('moves with the wall clock while the session runs', () => {
    sessionStore.startSession(T0)
    const { result } = renderHook(() => useSessionTick())

    expect(result.current).toBe(T0)

    advance(TICK_MS)
    expect(result.current).toBe(T0 + TICK_MS)

    advance(4 * TICK_MS)
    expect(result.current).toBe(T0 + 5 * TICK_MS)
  })

  it('stands still while the session is paused', () => {
    sessionStore.startSession(T0)
    const { result } = renderHook(() => useSessionTick())

    advance(4 * TICK_MS)
    const atPause = result.current
    act(() => sessionStore.pauseSession(atPause))

    advance(20 * TICK_MS)

    expect(result.current).toBe(atPause)
  })

  it('picks the clock back up on resume', () => {
    sessionStore.startSession(T0)
    const { result } = renderHook(() => useSessionTick())
    act(() => sessionStore.pauseSession(T0))

    advance(10 * SECOND)
    act(() => sessionStore.resumeSession(Date.now()))
    advance(TICK_MS)

    expect(result.current).toBe(T0 + 10 * SECOND + TICK_MS)
  })

  it('catches up the moment it resumes, without waiting for a tick', () => {
    // Otherwise the first frame after resume still reads the paused `now` while
    // the store has already credited the pause back, and the crayon grows for a
    // quarter second before snapping to its real length.
    sessionStore.startSession(T0)
    const { result } = renderHook(() => useSessionTick())
    act(() => sessionStore.pauseSession(T0))

    advance(10 * SECOND)
    act(() => sessionStore.resumeSession(Date.now()))

    expect(result.current).toBe(T0 + 10 * SECOND)
  })

  it('does not tick before the session starts', () => {
    const { result } = renderHook(() => useSessionTick())

    advance(20 * TICK_MS)

    expect(result.current).toBe(T0)
  })

  it('stops ticking once the session has ended', () => {
    sessionStore.setDuration(5)
    sessionStore.startSession(T0)
    const { result } = renderHook(() => useSessionTick())

    advance(5 * MINUTE)
    const atEnd = result.current

    advance(20 * TICK_MS)

    expect(atEnd).toBe(T0 + 5 * MINUTE)
    expect(result.current).toBe(atEnd)
  })

  it('clears its interval when the caller unmounts', () => {
    sessionStore.startSession(T0)
    const clear = vi.spyOn(globalThis, 'clearInterval')
    const { unmount } = renderHook(() => useSessionTick())

    unmount()

    expect(clear).toHaveBeenCalled()
    clear.mockRestore()
  })
})
