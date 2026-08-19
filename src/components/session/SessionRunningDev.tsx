'use client'

import { useLocale } from '@/lib/i18n/LocaleProvider'

/**
 * Placeholder for the child's area during a session. The timer bar (L1) sits
 * above it and owns everything to do with time; this card only holds the space
 * where S1 and the drawing surface will land in later steps.
 */
export function SessionRunningDev() {
  const { t } = useLocale()

  return (
    <section className="paper-card flex flex-col items-center gap-4 p-8">
      <p className="text-base text-ink-soft">{t('dev.session.running')}</p>
    </section>
  )
}
