'use client'

import { useEffect, useState } from 'react'

import { ThemeArt } from './ThemeArt'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { THEMES, type ThemeSlug } from '@/lib/subjects/themes'

/**
 * S1 — "뭐 그리고 싶어?" (flows §6).
 *
 * One question with boards turning underneath it. The question is the screen's
 * message; the boards are where an answer can be pointed at (§6.1), and the two
 * paper tabs are the two ways of answering — pointing or speaking (§6.14).
 *
 * Nothing here can go wrong: no confirmation step, no board that rejects a tap,
 * no timer nudging a choice along (§6.11 · PRD 4.2). Tapping the tab that is
 * already at the front does nothing at all, which is a feature, not an omission.
 */

/**
 * The stamp beat before the paper turns (§6.6: pop + turn together stay under
 * 0.3s). Kept in step with the `stamp-pop` animation in `globals.css`.
 */
export const POP_MS = 220

type Mode = 'pick' | 'say'

/** Hand-pinned, not machine-set (tone & manner §7): the paper leans, the tap
 *  target stays square. Literal classes so Tailwind can see them. */
const TILT = ['rotate-1', '-rotate-2', 'rotate-2', '-rotate-1'] as const

export function SubjectBoards() {
  const { t } = useLocale()
  const [mode, setMode] = useState<Mode>('pick')
  /* The card being stamped, and the theme whose board is showing. Local state
     on purpose: the mode is not remembered across sessions (decision 030), and
     a theme is not a decision yet, so the session store hears nothing (§6.6). */
  const [popping, setPopping] = useState<ThemeSlug | null>(null)
  const [picked, setPicked] = useState<ThemeSlug | null>(null)

  useEffect(() => {
    if (popping === null) return

    const timer = window.setTimeout(() => {
      setPicked(popping)
      setPopping(null)
    }, POP_MS)

    return () => window.clearTimeout(timer)
  }, [popping])

  const chooseMode = (next: Mode) => {
    // Choosing what is already chosen is a no-op — no wobble, no line of
    // copy, no sound (§6.14.2).
    if (next === mode) return
    setMode(next)
  }

  const showPicking = mode === 'pick'

  return (
    <section data-testid="subject-boards" className="flex w-full flex-col items-center gap-4">
      {/* The one message on the screen, shared by every board and never moved
          when the paper turns (§6.15.1). */}
      <h2 className="marker-underline font-display text-3xl text-anchor">
        {t('subject.heading')}
      </h2>

      {/* The grown-up's line, quieter and lower than the child's (§8.1). The
          arrow is a doodle pointing at the next step, never a control (§6.2). */}
      <p className="flex items-center gap-2 text-sm text-ink-soft">
        {t('subject.guardianNote')}
        {showPicking ? <GuardianArrow /> : null}
      </p>

      {/* Tabs and board are one piece of paper: no gap between them, or the
          tab stops reading as the edge of the sheet in front (§6.14.2). */}
      <div className="flex w-full flex-col items-center">
        <ModeTabs mode={mode} onChoose={chooseMode} />

        <div className="paper-card w-full p-4">
          {showPicking ? (
            picked === null ? (
              <ThemeGrid popping={popping} onPick={setPopping} />
            ) : (
              <VariationsPending slug={picked} />
            )
          ) : (
            <WritingBoard />
          )}
        </div>
      </div>
    </section>
  )
}

/**
 * Two index tabs of paper (§6.14.2). The one in front is the board you are
 * looking at; the other sits back a little. A single tap, never a hold: a big
 * target with a hold on it is not a gate, only friction for the grown-up
 * (decision 011 · decision 028).
 */
function ModeTabs({ mode, onChoose }: { mode: Mode; onChoose: (mode: Mode) => void }) {
  const { t } = useLocale()

  const tab = (value: Mode) => {
    const front = value === mode

    return (
      <button
        type="button"
        aria-pressed={front}
        onClick={() => onChoose(value)}
        className={`rounded-t-3xl border-2 border-b-0 border-ink px-8 pt-3 font-display text-2xl ${
          front
            ? 'z-10 -mb-0.5 bg-card pb-4 text-ink'
            : 'translate-y-1 bg-paper pb-3 text-ink-soft'
        }`}
      >
        {t(value === 'pick' ? 'subject.mode.pick' : 'subject.mode.say')}
      </button>
    )
  }

  return (
    <div className="flex w-full items-end justify-center gap-3">
      {tab('pick')}
      {tab('say')}
    </div>
  )
}

/**
 * Eight themes, two rows of four, all on one screen (§6.3): a two-year-old
 * cannot scroll on purpose, so there is nothing to scroll.
 *
 * The button carries padding the drawing does not, so the tap area reaches into
 * the gap between cards — the same generosity the drawing surface gives to a
 * traced line (§6.3, PRD 4.2).
 */
function ThemeGrid({
  popping,
  onPick,
}: {
  popping: ThemeSlug | null
  onPick: (slug: ThemeSlug) => void
}) {
  const { t } = useLocale()

  return (
    <div className="grid grid-cols-4 gap-3">
      {THEMES.map((theme, index) => (
        <button
          key={theme.slug}
          type="button"
          data-testid={`theme-card-${theme.slug}`}
          /* While one card is being stamped the others go quiet rather than
             queueing a second turn. Nothing tells the child so. */
          onClick={() => (popping === null ? onPick(theme.slug) : undefined)}
          className="flex p-2"
        >
          <span
            data-testid="theme-card-tilt"
            className={`paper-card flex w-full flex-col items-center gap-1 p-3 ${
              TILT[index % TILT.length]
            } ${popping === theme.slug ? 'stamp-pop' : ''}`}
          >
            <span className="flex h-24 w-24 items-center justify-center">
              <ThemeArt slug={theme.slug} />
            </span>
            {/* Decision 015: this locale's name above, the other language
                below, split by a line break rather than a separator. */}
            <span className="font-display text-2xl leading-tight text-ink">
              {t(`subject.${theme.slug}.name`)}
            </span>
            <span className="text-sm leading-tight text-ink-soft">
              {t(`subject.${theme.slug}.nameAlt`)}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}

/**
 * Development stand-in for the variations board (S1b, step 6). It shows the
 * theme that was just tapped so the turn is visible; there is deliberately no
 * way back, because the way back is "모두 보기", which S1b brings with it (§6.9).
 */
function VariationsPending({ slug }: { slug: ThemeSlug }) {
  const { t } = useLocale()

  return (
    <div className="flex flex-col items-center gap-4 p-6">
      <span className="aspect-square w-28">
        <ThemeArt slug={slug} />
      </span>
      <p className="text-base text-ink-soft">{t('dev.variations.pending')}</p>
    </div>
  )
}

/**
 * The waiting scene (§6.15.1): a pencil listening in front of an empty line.
 *
 * Not a grown-up's input screen that a child wandered into — a scene that reads
 * on its own to a child who taps 「말하기」 by accident, which is how the mode
 * toggle can be a child-sized tap at all (decision 029).
 *
 * There is no field, no `그려줘!` and no keyboard key here yet: those arrive
 * with the generation pipeline, behind the corner hold that guards them.
 * The space below stays empty — that is the keyboard's seat (§6.15.2).
 */
function WritingBoard() {
  return (
    <div className="flex items-end gap-4 px-4 pt-6 pb-16">
      <ListeningPencil />
      {/* A drawn line, not a field. Tapping it does nothing, and says nothing
          about doing nothing (§6.16 row 4). */}
      <span
        data-testid="writing-line"
        aria-hidden="true"
        className="mb-3 h-0 flex-1 border-b-2 border-dashed border-ink-soft"
      />
    </div>
  )
}

/**
 * The pencil leans in and waits. A tap makes it sparkle and nothing else: a
 * reply that changes no state is still a reply, and a screen that answers a
 * child with nothing at all reads as broken (§6.15.1, PRD 2장 원인-결과 놀이).
 */
function ListeningPencil() {
  const [sparkling, setSparkling] = useState(false)

  return (
    <span
      data-testid="listening-pencil"
      className="relative block h-20 w-16 shrink-0"
      onPointerDown={() => setSparkling(true)}
      onAnimationEnd={() => setSparkling(false)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 40 48"
        className="h-full w-full text-ink"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g transform="rotate(-14 20 26)">
          <path
            d="M13 8h14v24H13z"
            fill="var(--color-mustard)"
            fillOpacity="0.3"
          />
          <path d="M13 32h14l-7 11z" fill="var(--color-point-red)" fillOpacity="0.3" />
          <path d="M13 27h14" />
          <circle cx="17" cy="18" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="23" cy="18" r="1.3" fill="currentColor" stroke="none" />
          <path d="M17 22q3 2.5 6 0" />
        </g>
      </svg>

      {sparkling ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="sparkle-pop absolute -top-1 right-0 h-5 w-5 text-mustard"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M8 1v5M8 10v5M1 8h5M10 8h5" />
        </svg>
      ) : null}
    </span>
  )
}

/** Hand-drawn arrow (tone & manner §5 ⑥) — a scribble, never a button. */
function GuardianArrow() {
  return (
    <svg
      data-testid="guardian-arrow"
      aria-hidden="true"
      viewBox="0 0 32 26"
      className="h-6 w-8 text-ink-soft"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 4q11 0 15 7t2 12" />
      <path d="M15 18l5 5 5-5" />
    </svg>
  )
}
