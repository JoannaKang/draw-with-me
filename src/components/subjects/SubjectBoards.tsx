'use client'

import { useEffect, useState } from 'react'

import { PropArt } from './PropArt'
import { ThemeArt } from './ThemeArt'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { currentRotation } from '@/lib/subjects/rotation'
import { THEMES, type ThemeSlug } from '@/lib/subjects/themes'
import {
  visibleVariations,
  type PropKind,
  type Variation,
} from '@/lib/subjects/variations'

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

/** What the child pointed at, once — the plain card is the theme itself (§6.7). */
type Choice = { theme: ThemeSlug; variation: Variation | null }

/** One face of the variations board: a picture, a prop and a pair of names. */
type Card = {
  id: string
  /** i18n stem; the pair is `${key}.name` / `${key}.nameAlt` (§9.6). */
  key: Variation['key'] | `subject.${ThemeSlug}`
  prop: PropKind | null
}

/** The stamp in progress, and what it turns into when the beat is over. */
type Pop = { card: string; commit: () => void }

function cardOf({ theme, variation }: Choice): Card {
  // Plain borrows the theme's own name and picture so it reads as "the one I
  // just pointed at" rather than as a fifth option (§6.7 P4 · §9.6).
  return variation === null
    ? { id: 'plain', key: `subject.${theme}`, prop: null }
    : { id: variation.slug, key: variation.key, prop: variation.prop }
}

/** Hand-pinned, not machine-set (tone & manner §7): the paper leans, the tap
 *  target stays square. Literal classes so Tailwind can see them. */
const TILT = ['rotate-1', '-rotate-2', 'rotate-2', '-rotate-1'] as const

export function SubjectBoards({
  onConfirm,
}: {
  /**
   * 카드가 확정됐다 — 도장이 찍히고 난 뒤에 (§6.6 · §6.10).
   *
   * 이 화면이 아는 것은 여기까지다. 확정 뒤에 무엇이 오는지(S2 연출 · 도안)는 놀이 루프가
   * 알고 있고, 여기서 넘기는 것은 아이가 가리킨 것 그대로 두 값뿐이다 — 테마와, 그 테마의
   * 어느 카드였는지. 그냥 카드는 테마 자신이라 `'plain'`으로 간다 (§6.7 P4).
   */
  onConfirm: (theme: ThemeSlug, variationKey: string) => void
}) {
  const { t } = useLocale()
  const [mode, setMode] = useState<Mode>('pick')
  /* The card being stamped and the theme whose board is showing. Local state on
     purpose: the mode is not remembered across sessions (decision 030) and a
     theme is not a decision yet (§6.6). The one decision of this turn does not
     live here at all — it leaves through `onConfirm`. */
  const [pop, setPop] = useState<Pop | null>(null)
  const [theme, setTheme] = useState<ThemeSlug | null>(null)
  /* Read once, when the board comes up with the session, and held for the
     whole of it: the three cards a theme shows may not change underfoot
     (§6.8). The count itself moves at the S0 start hold. */
  const [rotation] = useState(currentRotation)

  useEffect(() => {
    if (pop === null) return

    const timer = window.setTimeout(() => {
      pop.commit()
      setPop(null)
    }, POP_MS)

    return () => window.clearTimeout(timer)
  }, [pop])

  const chooseMode = (next: Mode) => {
    // Choosing what is already chosen is a no-op — no wobble, no line of
    // copy, no sound (§6.14.2).
    if (next === mode) return
    setMode(next)
  }

  /* While one card is being stamped the others go quiet rather than queueing a
     second turn. Nothing tells the child so (decision 035). */
  const stamp = (card: string, commit: () => void) => {
    if (pop === null) setPop({ card, commit })
  }

  const writing = mode === 'say'
  const onVariations = !writing && theme !== null

  return (
    /* 판의 폭은 판이 정한다 (`--container-board`). 놀이 루프의 무대는 남은 자리를 전부
       쓰는 것이 규칙이고(play-loop §2.2), S1의 판은 여덟 칸이 한 판으로 읽히는 폭에서
       멈추는 것이 규칙이라(§6.3), 둘을 한 `main`의 폭 제약으로 묶을 수 없다.

       위 여백은 중립 띠와 같은 높이다 (`--play-band-height`, screen-map §0.2 원칙 3):
       보호자 스트립 바로 아래에 아이의 판이 붙지 않게 하는 완충이 S1에도 필요하고,
       무대(PlayStage)가 자기 띠를 갖는 것과 같은 이유다. */
    <section
      data-testid="subject-boards"
      className="mx-auto flex w-full max-w-board flex-col items-center gap-4 pt-5"
    >
      {/* The one message on the screen, shared by every board and never moved
          when the paper turns (§6.15.1). On the variations board the same slot
          asks the narrower question (§6.7); the writing board keeps the open
          one, because nothing there is bound to a theme (§6.12). */}
      <h2 className="marker-underline font-display text-3xl text-anchor">
        {t(writing || theme === null ? 'subject.heading' : `subject.${theme}.question`)}
      </h2>

      {/* The grown-up's line, quieter and lower than the child's (§8.1). The
          arrow is a doodle pointing at the next step, never a control (§6.2).
          "모두 보기" sits at the end of this line — the grown-up's voice, and
          out of the way of the four cards (§6.9). */}
      <div className="relative flex w-full items-center justify-center">
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          {t('subject.guardianNote')}
          {writing ? null : <GuardianArrow />}
        </p>

        {onVariations ? (
          <button
            type="button"
            onClick={() => setTheme(null)}
            className="absolute right-0 text-sm text-ink-soft underline decoration-dotted underline-offset-4"
          >
            {t('subject.showAll')}
          </button>
        ) : null}
      </div>

      {/* Tabs and board are one piece of paper: no gap between them, or the
          tab stops reading as the edge of the sheet in front (§6.14.2). */}
      <div className="flex w-full flex-col items-center">
        <ModeTabs mode={mode} onChoose={chooseMode} />

        <div className="paper-card w-full p-4">
          {writing ? (
            <WritingBoard />
          ) : theme === null ? (
            <ThemeGrid
              popping={pop?.card ?? null}
              onPick={(slug) => stamp(slug, () => setTheme(slug))}
            />
          ) : (
            <VariationBoard
              theme={theme}
              rotation={rotation}
              popping={pop?.card ?? null}
              onPick={(choice) => {
                const { id } = cardOf(choice)
                stamp(id, () => onConfirm(choice.theme, id))
              }}
            />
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
 *
 * 위 두 모서리는 손으로 자른 듯 서로 다르게 굴린다 (`paper-tab` / `paper-tab-alt`,
 * 톤앤매너 3장·7장). 같은 라운딩을 두 장에 쓰면 인쇄된 탭 두 개가 되고, 이 판은 아이가
 * 넘기는 종이라는 것이 탭의 유일한 일이다.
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
        className={`border-2 border-b-0 border-ink px-8 pt-3 font-display text-2xl ${
          value === 'pick' ? 'paper-tab' : 'paper-tab-alt'
        } ${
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
  popping: string | null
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
          onClick={() => onPick(theme.slug)}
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
 * S1b — the same question, narrowed (§6.7).
 *
 * Four cards in one row: plain first and always in the same place, then the
 * three variations this session turned up (§6.8). Four rather than eight, and
 * each card bigger than a theme card, so the second board is easier to hit than
 * the first — the load of choosing goes down, not up (§6.11).
 */
function VariationBoard({
  theme,
  rotation,
  popping,
  onPick,
}: {
  theme: ThemeSlug
  rotation: number
  popping: string | null
  onPick: (choice: Choice) => void
}) {
  const choices: Choice[] = [
    { theme, variation: null },
    ...visibleVariations(theme, rotation).map((variation) => ({ theme, variation })),
  ]

  return (
    <div className="grid grid-cols-4 gap-4">
      {choices.map((choice, index) => {
        const card = cardOf(choice)

        return (
          <button
            key={card.id}
            type="button"
            data-testid={`variation-card-${card.id}`}
            onClick={() => onPick(choice)}
            className="flex p-2"
          >
            <span
              className={`paper-card flex w-full flex-col items-center gap-1 p-4 ${
                TILT[index % TILT.length]
              } ${popping === card.id ? 'stamp-pop' : ''}`}
            >
              <CardFace theme={theme} card={card} size="w-32" />
            </span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * A card's picture and its two names.
 *
 * The picture is the theme's own drawing with one prop laid over it: a theme's
 * four cards share a tracing layer (drawing contract 7), so what tells them
 * apart is the colouring layer, and the prop is the visible part of it (§6.7).
 * The prop keeps to a corner — the biggest area to colour is always the subject
 * itself (theme-variations §2.2 C4).
 */
function CardFace({
  theme,
  card,
  size,
}: {
  theme: ThemeSlug
  card: Card
  size: string
}) {
  const { t } = useLocale()

  return (
    <>
      <span className={`relative flex aspect-square items-center justify-center ${size}`}>
        <ThemeArt slug={theme} />
        {card.prop === null ? null : (
          <span className="absolute right-0 bottom-0 h-1/2 w-1/2">
            <PropArt kind={card.prop} />
          </span>
        )}
      </span>
      {/* Decision 015: this locale's name above, the other language below. */}
      <span className="font-display text-2xl leading-tight text-ink">
        {t(`${card.key}.name`)}
      </span>
      <span className="text-sm leading-tight text-ink-soft">
        {t(`${card.key}.nameAlt`)}
      </span>
    </>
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
