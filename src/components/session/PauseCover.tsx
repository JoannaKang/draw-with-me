'use client'

import { useLocale } from '@/lib/i18n/LocaleProvider'

/**
 * L2 — the sheet of paper laid over the child's area while the session is
 * paused (flows §5.2).
 *
 * Not a dimming overlay: a cream sheet taped down at two corners, so it reads
 * as "covered over" rather than "taken away" and the child expects it to be
 * lifted again. It sits under the guardian strip, which stays live — a pause is
 * exactly when a grown-up reaches for the language toggle.
 *
 * It absorbs the child's taps by being there. No wobble, no chime, no second
 * line of text: a rejection would turn a rest into a failure (PRD 4.2 ·
 * CLAUDE.md rule 4), and this screen is resting.
 */
export function PauseCover() {
  const { t } = useLocale()

  return (
    <div
      data-testid="pause-cover"
      className="paper-card absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 text-center"
    >
      {/* Masking tape (tone & manner §5 ⑤), one piece at each top corner. */}
      <span
        aria-hidden="true"
        className="absolute -top-3 left-6 h-6 w-20 -rotate-6 bg-mustard/80"
      />
      <span
        aria-hidden="true"
        className="absolute -top-3 right-6 h-6 w-20 rotate-3 bg-point-pink/80"
      />

      {/* The child's line, then the grown-up's — two voices, two sizes. */}
      <p className="font-display text-4xl text-ink">{t('timer.paused.heading')}</p>
      <p className="text-base text-ink-soft">{t('timer.paused.body')}</p>
    </div>
  )
}
