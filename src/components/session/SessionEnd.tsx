'use client'

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'

import { ColourfulTitle } from '@/components/ColourfulTitle'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { MS_PER_MINUTE } from '@/lib/session/durations'
import type { SessionState } from '@/lib/session/sessionClock'
import { sessionStore } from '@/lib/session/sessionStore'

/**
 * How long the child's half holds the screen (flows §7.1).
 *
 * Long enough to be read aloud, short enough that nobody starts waiting — which
 * is why there is no way to skip it. A skip control would turn three seconds
 * into a queue.
 */
export const FAREWELL_MS = 3_000

/**
 * S6 — the goodbye, then today's activity (flows §7).
 *
 * Two halves in sequence rather than one screen split in two: the child is told
 * the play is over, and only after that is the grown-up shown the numbers. A
 * two-year-old and a summary card do not belong in the same frame (§8.1).
 *
 * Nothing here judges. The card states what happened and stops — no "well
 * done", no total to beat, no count of zero standing in for something that did
 * not happen (decision 013 · PRD 4.2).
 */
export function SessionEnd() {
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )
  const [handedOver, setHandedOver] = useState(false)

  /* A hand-over, not an animation: it runs the same for a viewer who asked for
     reduced motion, because what moves is the audience, not the pixels. */
  useEffect(() => {
    const timer = window.setTimeout(() => setHandedOver(true), FAREWELL_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return handedOver ? <Summary session={session} /> : <Farewell />
}

/** The child's half: the logo comes back to the middle, and that is all. */
function Farewell() {
  const { t } = useLocale()

  return (
    <div
      data-testid="session-farewell"
      className="flex w-full flex-col items-center gap-6 py-6 text-center"
    >
      <OvalFrame>
        <ColourfulTitle
          text={t('app.title')}
          className="font-display text-5xl leading-tight tracking-tight"
        />
      </OvalFrame>

      {/* The child's line above and large, the grown-up's below and small. */}
      <p className="font-display text-4xl text-ink">{t('session.end.heading')}</p>
      <p className="text-base text-ink-soft">{t('session.end.body')}</p>
    </div>
  )
}

/**
 * The grown-up's half (flows §7.2).
 *
 * Only rows that stand for something that happened: a session that laid out no
 * paper has no drawings row, and one that never stopped has no pause row. A
 * blank or a zero would be a made-up fact.
 */
function Summary({ session }: { session: SessionState }) {
  const { t } = useLocale()
  const drawings = useSyncExternalStore(
    drawingsStore.subscribe,
    drawingsStore.getSnapshot,
    drawingsStore.getServerSnapshot,
  )

  /* Reaching zero is finishing, so the time together is the length that was
     agreed — pauses were time together too, and they have their own row. */
  const minutes = Math.round(session.durationMs / MS_PER_MINUTE)
  const paused = session.pauseCount > 0
  /* 세션 중 S3에 진입한 횟수 = 저장된 종이 수 (play-loop §8.4 / D-58). 그리다 만 종이도
     한 장이다 — 세지 않는 쪽이 오히려 "이건 그림이 아니다"라는 판정이 된다. */
  const drawn = drawings.length

  return (
    <div
      data-testid="session-summary"
      className="paper-card flex w-full flex-col items-center gap-6 px-8 py-8"
    >
      <h2 className="marker-underline font-display text-3xl text-anchor">
        {t('summary.heading')}
      </h2>

      <dl className="flex w-full max-w-md flex-col gap-4">
        {drawn > 0 ? (
          <Row testId="summary-drawings" label={t('summary.drawings')}>
            <Amount value={drawn} unit={t('summary.unit.count')} />
          </Row>
        ) : null}

        <Row testId="summary-duration" label={t('summary.duration')}>
          <Amount value={minutes} unit={t('summary.unit.minutes')} />
        </Row>

        {paused ? (
          <Row testId="summary-paused" label={t('summary.paused')}>
            <Amount value={session.pauseCount} unit={t('summary.unit.times')} />
            {/* A separator, not copy — decision 015 keeps the pair on one line. */}
            <span aria-hidden="true" className="text-ink-soft">
              ·
            </span>
            <Amount value={pausedMinutes(session)} unit={t('summary.unit.minutes')} />
          </Row>
        ) : null}
      </dl>

      {/* A tap: what it opens is S0, where the start hold gates the next
          session anyway (flows §7.2). Locking it twice gates nothing. */}
      <button
        type="button"
        onClick={() => sessionStore.reset()}
        className="stamp-button bg-mustard px-10 py-4 font-display text-2xl text-ink"
      >
        {t('summary.again')}
      </button>
    </div>
  )
}

/**
 * Whole minutes of pause, rounded — except that a pause of seconds still shows
 * as a minute. "1번 · 0분" reads as a contradiction: it stopped, so time
 * passed, and the row exists to say so plainly (flows §5.4).
 */
function pausedMinutes(session: SessionState): number {
  return Math.max(1, Math.round(session.pausedTotalMs / MS_PER_MINUTE))
}

function Row({
  testId,
  label,
  children,
}: {
  testId: string
  label: string
  children: ReactNode
}) {
  return (
    <div
      data-testid={testId}
      className="flex items-baseline justify-between gap-4 border-b-2 border-dotted border-ink-soft/40 pb-2"
    >
      <dt className="text-base text-ink-soft">{label}</dt>
      <dd className="flex items-baseline gap-2">{children}</dd>
    </div>
  )
}

/**
 * A number beside its unit, never inside a sentence (decision 015 · §9.4). The
 * dictionary holds no interpolation, so word order stays the dictionary's
 * problem in every language.
 */
function Amount({ value, unit }: { value: number; unit: string }) {
  return (
    <span className="flex items-baseline gap-1">
      <span className="font-display text-2xl text-ink tabular-nums">{value}</span>
      <span className="text-base text-ink-soft">{unit}</span>
    </span>
  )
}

/**
 * The oval frame logo (tone & manner §5 ①): two hand-drawn ovals, one leaning
 * off the other, with a dot at each side. The same mark the app opens on, back
 * in the middle of the screen — the session closes where it began.
 */
function OvalFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid h-48 w-96 max-w-full place-items-center">
      <svg
        data-testid="oval-frame"
        aria-hidden="true"
        viewBox="0 0 384 192"
        className="absolute inset-0 h-full w-full"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      >
        {/* Neither oval is a true ellipse and the two do not agree — no
            perfect curves anywhere (tone & manner §3). */}
        <path
          d="M14 98C10 52 102 10 196 12C288 14 374 48 372 94C370 140 280 180 190 178C98 176 18 144 14 98Z"
          stroke="var(--color-anchor)"
        />
        <path
          d="M28 96C25 58 106 25 194 26C280 27 358 56 356 96C354 134 274 166 190 165C104 164 31 134 28 96Z"
          stroke="var(--color-point-red)"
          transform="rotate(-1.5 192 96)"
        />
        <circle cx="44" cy="96" r="4" fill="var(--color-mustard)" stroke="none" />
        <circle cx="340" cy="96" r="4" fill="var(--color-mustard)" stroke="none" />
      </svg>

      <div className="relative px-14">{children}</div>
    </div>
  )
}
