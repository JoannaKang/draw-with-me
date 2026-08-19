'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

import { useLocale } from '@/lib/i18n/LocaleProvider'
import { MS_PER_MINUTE } from '@/lib/session/durations'
import { remainingMs } from '@/lib/session/sessionClock'
import { sessionStore } from '@/lib/session/sessionStore'

const TICK_MS = 1_000

/**
 * Placeholder for everything that comes after the start hold. It exists so the
 * hold has somewhere to land while the crayon timer bar and S1 are still ahead
 * of us; step 3 of the delivery plan replaces it wholesale.
 */
export function SessionRunningDev() {
  const { t } = useLocale()
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )

  /*
   * The interval only asks for a repaint; it never accumulates time. Every
   * displayed value is recomputed from the wall clock (flows §10.3), so a tab
   * that iPadOS throttled in the background still shows the truth on return.
   */
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(id)
  }, [])

  const minutesLeft = Math.ceil(remainingMs(session, now) / MS_PER_MINUTE)

  return (
    <section className="paper-card flex flex-col items-center gap-4 p-8">
      <p className="text-base text-ink-soft">{t('dev.session.running')}</p>
      <p className="flex items-baseline gap-3">
        <span className="text-base text-ink-soft">{t('dev.session.remaining')}</span>
        <span className="font-display text-3xl text-ink tabular-nums">
          {minutesLeft}
          {t('session.setup.custom.unit')}
        </span>
      </p>
    </section>
  )
}
