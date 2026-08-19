'use client'

import { useState, useSyncExternalStore } from 'react'

import { ColourfulTitle } from '@/components/ColourfulTitle'
import { HoldButton } from '@/components/HoldButton'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import {
  DEFAULT_MINUTES,
  MS_PER_MINUTE,
  PRESET_MINUTES,
  STEP_MINUTES,
  type PresetMinutes,
} from '@/lib/session/durations'
import { sessionStore } from '@/lib/session/sessionStore'
import { countSessionStart } from '@/lib/subjects/rotation'

/**
 * S0 — the only screen with nothing for the child to touch (flows §2).
 *
 * Every reachable value is a length the app is happy to run, so there is no
 * validation, no disabled control and no warning anywhere below: the stepper
 * simply goes quiet at its bounds (flows §2.3, PRD 4.2).
 */
export function SessionSetup() {
  const { t } = useLocale()
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )
  const [customOpen, setCustomOpen] = useState(false)

  const minutes = session.durationMs / MS_PER_MINUTE

  const choosePreset = (preset: PresetMinutes) => {
    sessionStore.setDuration(preset)
    // flows §2.3: the two ways of choosing are never active at the same time.
    setCustomOpen(false)
  }

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <div className="flex flex-col items-center gap-2">
        <ColourfulTitle
          text={t('app.title')}
          className="font-display text-5xl leading-tight tracking-tight"
        />
        <h2 className="marker-underline font-display text-3xl text-anchor">
          {t('session.setup.heading')}
        </h2>
      </div>

      {/* One row of five, never wrapped — the row reads as a ruler of
          short-to-long even to a child who cannot read the numbers (§2.2). */}
      <div
        role="group"
        aria-label={t('session.setup.heading')}
        className="flex flex-row flex-nowrap items-center justify-center gap-3"
      >
        {PRESET_MINUTES.map((preset) => {
          const selected = !customOpen && preset === minutes

          return (
            <button
              key={preset}
              type="button"
              aria-pressed={selected}
              onClick={() => choosePreset(preset)}
              className={`stamp-button flex flex-col items-center leading-none ${
                selected
                  ? 'bg-mustard px-6 py-5 text-2xl text-ink'
                  : 'bg-card px-4 py-3 text-xl text-ink-soft'
              }`}
            >
              <span className="font-display">{t(`session.setup.preset.${preset}`)}</span>
              {preset === DEFAULT_MINUTES ? (
                <span className="mt-1 text-xs text-ink-soft">
                  {t('session.setup.preset.default')}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      {customOpen ? (
        <div className="flex items-center gap-5">
          <button
            type="button"
            aria-label={t('session.setup.custom.less')}
            onClick={() => sessionStore.setDuration(minutes - STEP_MINUTES)}
            className="stamp-button bg-card px-5 py-2 text-2xl text-ink"
          >
            {/* Glyphs, not copy — the readable name comes from the dictionary. */}
            <span aria-hidden="true">−</span>
          </button>

          <span className="font-display text-3xl text-ink tabular-nums">
            {minutes}
            <span className="ml-1 text-2xl">{t('session.setup.custom.unit')}</span>
          </span>

          <button
            type="button"
            aria-label={t('session.setup.custom.more')}
            onClick={() => sessionStore.setDuration(minutes + STEP_MINUTES)}
            className="stamp-button bg-card px-5 py-2 text-2xl text-ink"
          >
            <span aria-hidden="true">+</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCustomOpen(true)}
          className="text-base text-ink-soft underline decoration-dotted underline-offset-4"
        >
          {t('session.setup.custom.open')}
        </button>
      )}

      <HoldButton
        onComplete={() => {
          /* flows §6.8 fixes the variation sets at exactly this moment, so the
             session count moves here rather than when the board mounts. */
          countSessionStart()
          /* 새 세션의 빈 서랍 — 오늘의 요약이 어제 그린 것을 세지 않는다
             (play-loop §8.4). 회전 카운터와 같은 자리다 (결정 036). */
          drawingsStore.beginSession()
          sessionStore.startSession()
        }}
        hint={t('session.setup.start.hold')}
        className="bg-card px-12 py-5 font-display text-3xl text-ink"
      >
        {t('session.setup.start')}
      </HoldButton>

      <p className="text-sm text-ink-soft">{t('session.setup.guardianNote')}</p>
    </div>
  )
}
