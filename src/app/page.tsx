'use client'

import { useSyncExternalStore } from 'react'

import { LanguageToggle } from '@/components/LanguageToggle'
import { SessionRunningDev } from '@/components/session/SessionRunningDev'
import { SessionSetup } from '@/components/session/SessionSetup'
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

  return (
    <main
      className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-10"
      style={{
        paddingTop: 'calc(2.5rem + var(--safe-top))',
        paddingBottom: 'calc(2.5rem + var(--safe-bottom))',
      }}
    >
      {/* Guardian strip: the language toggle is a tap, not a gate (flows §3). */}
      <header className="flex items-start justify-end">
        <LanguageToggle />
      </header>

      {inPreview ? <SessionSetup /> : <SessionRunningDev />}
    </main>
  )
}
