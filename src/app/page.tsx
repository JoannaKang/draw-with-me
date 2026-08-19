'use client'

import { useSyncExternalStore } from 'react'

import { LanguageToggle } from '@/components/LanguageToggle'
import { PauseCover } from '@/components/session/PauseCover'
import { SessionRunningDev } from '@/components/session/SessionRunningDev'
import { SessionSetup } from '@/components/session/SessionSetup'
import { TimerBar } from '@/components/session/TimerBar'
import { sessionStore } from '@/lib/session/sessionStore'

export default function Home() {
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )

  /*
   * `phaseOf` needs a `now`, but reading the clock during render is impure and
   * this branch does not need it: `preview` is defined as "not started yet"
   * (flows §5.5), which the stored state answers on its own.
   */
  const inPreview = session.startedAt === null
  /* Same reasoning: `paused` is a stored fact, not something the clock derives. */
  const isPaused = session.pausedAt !== null

  return (
    <>
      {/* L1 spans the full width above everything, so the crayon's left end sits
          at the edge of the screen rather than inside the page gutter. */}
      {inPreview ? null : <TimerBar />}

      <main
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-10"
        style={{
          paddingTop: inPreview ? 'calc(2.5rem + var(--safe-top))' : '2.5rem',
          paddingBottom: 'calc(2.5rem + var(--safe-bottom))',
        }}
      >
        {/* Guardian strip: the language toggle is a tap, not a gate (flows §3). */}
        <header className="flex items-start justify-end">
          <LanguageToggle />
        </header>

        {inPreview ? (
          <SessionSetup />
        ) : (
          /* The child's area, and the sheet that covers it during a pause. The
             guardian strip above is outside this box and stays reachable. */
          <div className="relative">
            <SessionRunningDev />
            {isPaused ? <PauseCover /> : null}
          </div>
        )}
      </main>
    </>
  )
}
