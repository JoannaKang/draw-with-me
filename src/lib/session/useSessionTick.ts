'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

import { phaseOf } from './sessionClock'
import { sessionStore } from './sessionStore'

/**
 * Four repaints a second: fast enough that the closing count lands on the right
 * word within a frame of the right moment, and that the crayon's length reads
 * as a slide rather than a series of steps.
 */
export const TICK_MS = 250

/**
 * The repaint signal for anything that shows the passing of time.
 *
 * It is *only* a signal. The interval never accumulates time — every displayed
 * value comes from a pure `sessionClock` reader given the `now` returned here,
 * so a tab that iPadOS throttled in the background still shows the truth on the
 * first tick after it wakes (flows §10.3).
 *
 * The interval stops whenever the clock itself is standing still — before the
 * start hold, while paused, and after the session has ended — so a paused
 * crayon costs nothing and cannot drift.
 */
export function useSessionTick(intervalMs: number = TICK_MS): number {
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )

  const [now, setNow] = useState(() => Date.now())

  const phase = phaseOf(session, now)
  const running = phase !== 'preview' && phase !== 'paused' && phase !== 'ended'

  useEffect(() => {
    if (!running) return

    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [running, intervalMs])

  return now
}
