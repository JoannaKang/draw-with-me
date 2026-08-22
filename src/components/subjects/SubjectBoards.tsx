'use client'

import { useEffect, useMemo, useState } from 'react'

import { DesignArt } from './DesignArt'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { CATEGORIES, type Category, type CategorySlug } from '@/lib/subjects/categories'
import { subjectNameStem } from '@/lib/subjects/naming'
import { categoryBlock, type Block, type PaperChoice } from '@/lib/subjects/playlist'
import { currentRotation } from '@/lib/subjects/rotation'
import type { ThemeSlug } from '@/lib/subjects/themes'

/**
 * S1 — 두 판과 한 질문 (scratch-loop §8.4 · session-setup §6).
 *
 * 판 위에 서는 것은 **카테고리**이고(자산이 있는 것만), 그 아래 판은 그 카테고리의
 * **도안 판**이다. 아이가 밟는 길은 그대로 둘이다 — 가리키면 판이 넘어가고, 한 번 더
 * 가리키면 그것이 확정이다. 6 → 4 → 끝은 8 → 4보다 오히려 가볍다 (§8.4).
 *
 * **여기서 고르는 것은 첫 종이 한 장이 아니라 블록 하나다** (§8.1 · R4'). 도안 판에 선
 * 카드가 곧 이어서 올 종이들이고, 고르지 않은 카드는 사라지는 것이 아니라 차례를
 * 기다린다. 그래서 이 판이 보여주는 것은 제 나름의 목록이 아니라 **재생 목록이 이 세션에
 * 이미 정해 둔 블록 그대로**여야 하고, 같은 순수 함수(`categoryBlock`)를 같은 회전으로
 * 부르는 것이 그 방법이다 — 판과 줄이 갈라지면 카드가 지키지 못할 약속을 한 것이 된다.
 *
 * 실패할 수 있는 자리는 여전히 없다: 확인 단계도, 탭을 거절하는 판도, 고르라고 재촉하는
 * 시계도 없다 (§6.11 · PRD 4.2). 앞에 나와 있는 탭을 다시 눌러도 아무 일도 일어나지
 * 않는 것이 그 원칙의 가장 작은 판이다.
 */

/**
 * The stamp beat before the paper turns (§6.6: pop + turn together stay under
 * 0.3s). Kept in step with the `stamp-pop` animation in `globals.css`.
 */
export const POP_MS = 220

type Mode = 'pick' | 'say'

/** The stamp in progress, and what it turns into when the beat is over. */
type Pop = { card: string; commit: () => void }

/** 이 세션에 판 위에 설 카테고리 한 칸 — 카드의 그림도 겹친 장 수도 블록이 정한다. */
type Board = { category: Category; block: Block }

/** 한 도안 카드의 id — 같은 `plain`이 두 테마에서 오므로 테마까지 함께 부른다. */
const idOf = (paper: PaperChoice) => `${paper.theme}-${paper.variationKey}`

/**
 * 카드 뒤에 겹치는 빈 종이 — **min(2, 블록의 남은 장 수)** (§8.4).
 *
 * "이 안에 여러 장이 들어 있다"를 글자 없이 말하는 유일한 방법이고, 동시에 정직해야 하는
 * 자리다: 도안이 하나뿐인 카테고리의 카드는 겹치지 않는다. 자산이 얇은 묶음이 두꺼운
 * 척하면 카드가 지키지 못할 약속을 한 것이 된다.
 */
const stackedSheets = (block: Block) => Math.min(2, block.papers.length - 1)

/** Hand-pinned, not machine-set (tone & manner §7): the paper leans, the tap
 *  target stays square. Literal classes so Tailwind can see them. */
const TILT = ['rotate-1', '-rotate-2', 'rotate-2', '-rotate-1'] as const

/** 겹친 장의 어긋남 — 각각 1~2도, 앞장 밖으로 가장자리만 (§8.4 · §16 질문 16). */
const SHEET_TILT = [
  'rotate-2 translate-x-1 -translate-y-1',
  '-rotate-1 -translate-x-1 translate-y-1',
] as const

/** 한 줄에 세 칸 (§8.4 그리드 규격 — 2 × 3 고정, 스크롤 없음). */
const PER_ROW = 3

/**
 * 도안 이름이 **한 줄로** 들어가는 크기 사다리 (§8.4 카드 이름 · 결정 015).
 *
 * 「브라키오사우루스」 여덟 자는 카드 폭보다 길어 기본 크기에서 "브라키오사우루/스"로
 * 꺾인다. 이름이 두 줄이 되면 그것은 두 낱말로 읽히므로(보호자가 읽어 주는 한 이름이다,
 * PRD 4.6) 크기를 한 단계 내려 한 줄을 지킨다.
 *
 * **판 단위로 고른다.** 카드마다 글자 크기가 다르면 판이 어수선하고, 긴 이름 카드만
 * 작아지면 그 카드가 덜 중요한 것처럼 보인다 — 넷이 같은 크기의 네 장이어야 한다.
 *
 * `room`은 그 크기에서 카드 한 줄에 들어가는 **한글 글자 수**다 — 실측(iPad landscape,
 * `Jua` 한 자가 0.81em)에서 한 단계씩 여유를 두고 내린 값이고, 크기 자체는 타이포
 * 단계(`text-*`)에서만 온다. 여기에 px은 없다.
 */
const NAME_STEPS = [
  { className: 'text-2xl', room: 7 },
  { className: 'text-xl', room: 8.5 },
  { className: 'text-lg', room: 10 },
] as const

/** 한글·가나·한자는 한 자 폭, 라틴은 그 절반 남짓 — 이름 한 줄의 길이 (근사). */
const WIDE = /[ᄀ-ᇿ぀-ヿ㄰-㆏一-鿿가-힯]/

function lineWidth(name: string): number {
  return [...name].reduce((sum, letter) => sum + (WIDE.test(letter) ? 1 : 0.55), 0)
}

/** 이 판의 이름들이 전부 한 줄로 들어가는 가장 큰 크기. */
function nameSize(names: readonly string[]): string {
  const widest = Math.max(0, ...names.map(lineWidth))
  const step = NAME_STEPS.find(({ room }) => widest <= room)

  return (step ?? NAME_STEPS[NAME_STEPS.length - 1]!).className
}

/**
 * 마지막 줄이 짧으면 가운데로 (§8.4 "5칸일 때 윗줄 3 · 아랫줄 2").
 *
 * 열을 여섯으로 잡고 카드가 두 열씩 차지한다 — 그래야 남은 한두 칸을 반 칸씩 밀어
 * 가운데에 세울 수 있다. 칸 수가 바뀌어도 배치가 저절로 따라오므로, 우주가 서는
 * 날(§8.5) 이 함수는 손대지 않은 채로 꽉 찬 2 × 3을 만든다.
 */
function offsetOf(index: number, total: number): string {
  const lastRow = total - (total % PER_ROW || PER_ROW)
  if (index !== lastRow) return ''

  const left = total - lastRow
  if (left === 2) return 'col-start-2'
  return left === 1 ? 'col-start-3' : ''
}

export function SubjectBoards({
  onConfirm,
}: {
  /**
   * 카드가 확정됐다 — 도장이 찍히고 난 뒤에 (§6.6 · §6.10).
   *
   * 이 화면이 아는 것은 여기까지다. 확정 뒤에 무엇이 오는지(S2 연출 · 재생 목록)는 놀이
   * 루프가 알고 있고, 여기서 넘기는 것은 아이가 가리킨 도안 그대로 두 값뿐이다 — 어느
   * 테마의, 어느 카드였는지. 대표 도안은 테마 자신이라 `'plain'`으로 간다 (§6.7 P4).
   */
  onConfirm: (theme: ThemeSlug, variationKey: string) => void
}) {
  const { t } = useLocale()
  const [mode, setMode] = useState<Mode>('pick')
  /* The card being stamped and the category whose board is showing. Local state
     on purpose: the mode is not remembered across sessions (decision 030) and a
     category is not a decision yet (§6.6). The one decision of this turn does
     not live here at all — it leaves through `onConfirm`. */
  const [pop, setPop] = useState<Pop | null>(null)
  const [category, setCategory] = useState<CategorySlug | null>(null)
  /* Read once, when the board comes up with the session, and held for the
     whole of it: the cards a category shows may not change underfoot (§6.8 ·
     §8.4 회전 표). The count itself moves at the S0 start hold. */
  const [rotation] = useState(currentRotation)

  /*
   * 이 세션의 판 — 자산이 있는 카테고리만, 카탈로그 순서 그대로 (§8.4 · §8.5).
   *
   * **빈 블록은 칸을 갖지 않는다.** 회색 칸도 "준비 중"도 잠금 표시도 두지 않으므로,
   * 아트가 없다는 사실이 판에서 조용히 사라지는 것으로만 나타난다 (screen-map §4).
   *
   * 판의 순서는 회전하지 않는다 — 도는 것은 재생 목록의 블록 순서와 블록 안 도안 창이고
   * (§8.4 회전 표), 카드 자리는 아이가 세션을 거듭하며 외우는 자리다.
   */
  const boards: readonly Board[] = useMemo(
    () =>
      CATEGORIES.map((one) => ({
        category: one,
        block: categoryBlock(one, rotation),
      })).filter((board) => board.block.papers.length > 0),
    [rotation],
  )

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
  const open = boards.find((board) => board.category.slug === category) ?? null
  const onDesigns = !writing && open !== null

  return (
    /* 판의 폭은 판이 정한다 (`--container-board`). 놀이 루프의 무대는 남은 자리를 전부
       쓰는 것이 규칙이고(play-loop §2.2), S1의 판은 칸이 한 판으로 읽히는 폭에서
       멈추는 것이 규칙이라(§8.4), 둘을 한 `main`의 폭 제약으로 묶을 수 없다.

       위 여백은 중립 띠와 같은 높이다 (`--play-band-height`, screen-map §0.2 원칙 3):
       보호자 스트립 바로 아래에 아이의 판이 붙지 않게 하는 완충이 S1에도 필요하고,
       무대(PlayStage)가 자기 띠를 갖는 것과 같은 이유다. */
    <section
      data-testid="subject-boards"
      className="mx-auto flex w-full max-w-board flex-col items-center gap-4 pt-5"
    >
      {/* The one message on the screen, shared by every board and never moved
          when the paper turns (§6.15.1). 도안 판에서는 같은 자리가 짧은 한 줄을
          묻는다 — 카테고리 이름은 방금 고른 카드가 이미 말했다 (§12.6 개정). 쓰기
          판은 열린 질문을 그대로 든다, 거기에는 묶인 것이 없으므로 (§6.12). */}
      <h2 className="marker-underline font-display text-3xl text-anchor">
        {t(onDesigns ? 'category.question' : 'subject.heading')}
      </h2>

      {/* The grown-up's line, quieter and lower than the child's (§8.1). The
          arrow is a doodle pointing at the next step, never a control (§6.2).
          "모두 보기" sits at the end of this line — the grown-up's voice, and
          out of the way of the cards (§6.9). */}
      <div className="relative flex w-full items-center justify-center">
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          {t('subject.guardianNote')}
          {writing ? null : <GuardianArrow />}
        </p>

        {onDesigns ? (
          <button
            type="button"
            onClick={() => setCategory(null)}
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
          ) : open === null ? (
            <CategoryGrid
              boards={boards}
              popping={pop?.card ?? null}
              onPick={(slug) => stamp(`category-${slug}`, () => setCategory(slug))}
            />
          ) : (
            <DesignBoard
              block={open.block}
              popping={pop?.card ?? null}
              onPick={(paper) =>
                stamp(`design-${idOf(paper)}`, () =>
                  onConfirm(paper.theme, paper.variationKey),
                )
              }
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
 * S1a — 카테고리 판 (§8.4).
 *
 * 두 줄에 세 칸씩, 전부 한 화면에 (§6.3 계승): 두 살은 스크롤을 뜻대로 하지 못하므로
 * 스크롤할 것을 두지 않는다.
 *
 * 버튼이 카드보다 넉넉한 것은 그대로다 — 탭 판정이 카드 사이 간격의 절반까지, 그리고
 * **겹친 장 바깥까지** 미친다 (§8.4 탭 판정 · §3.1 규칙 6).
 */
function CategoryGrid({
  boards,
  popping,
  onPick,
}: {
  boards: readonly Board[]
  popping: string | null
  onPick: (slug: CategorySlug) => void
}) {
  const { t } = useLocale()

  return (
    /* 간격은 카드 한 변의 25% (§8.4) — 버튼의 `p-2`가 그 절반을 탭 판정으로 도로
       가져가므로, 눈에 보이는 간격은 넓고 손에 닿는 간격은 좁다. */
    <div className="grid grid-cols-6 gap-10">
      {boards.map(({ category, block }, index) => (
        <button
          key={category.slug}
          type="button"
          data-testid={`category-card-${category.slug}`}
          onClick={() => onPick(category.slug)}
          className={`col-span-2 flex p-2 ${offsetOf(index, boards.length)}`}
        >
          <span
            data-testid="card-tilt"
            className={`relative flex w-full ${TILT[index % TILT.length]} ${
              popping === `category-${category.slug}` ? 'stamp-pop' : ''
            }`}
          >
            <StackedSheets count={stackedSheets(block)} />

            <span className="paper-card relative flex w-full flex-col items-center gap-1 p-3">
              {/* 그림은 대표 도안의 것 그대로 — 묶음을 뜻하는 기호를 두지 않는다.
                  그리고 그 그림이 첫 종이로 오므로(R8) 카드가 곧 약속이 된다. */}
              <span className="flex aspect-[19/10] w-full items-center justify-center">
                <DesignArt
                  theme={block.papers[0]!.theme}
                  variationKey={block.papers[0]!.variationKey}
                />
              </span>
              {/* Decision 015: this locale's name above, the other language
                  below, split by a line break rather than a separator. */}
              <span className="font-display text-2xl leading-tight text-ink">
                {t(`category.${category.slug}.name`)}
              </span>
              <span className="text-sm leading-tight text-ink-soft">
                {t(`category.${category.slug}.nameAlt`)}
              </span>
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}

/**
 * 카드 뒤로 살짝 어긋난 빈 종이 (§8.4).
 *
 * **가장자리만 삐져나오고 안은 비어 있다.** 다른 도안의 그림을 미리 보여 주면, 그 그림이
 * 그 세션 블록에 없을 때 화면이 거짓말을 한 것이 된다 — 겹친 장이 말하는 것은 "무엇이
 * 들었나"가 아니라 "여럿 들었다" 하나뿐이다.
 */
function StackedSheets({ count }: { count: number }) {
  return (
    <>
      {SHEET_TILT.slice(0, count).map((tilt) => (
        <span
          key={tilt}
          data-testid="stacked-sheet"
          aria-hidden="true"
          className={`paper-card absolute inset-0 bg-paper-back ${tilt}`}
        />
      ))}
    </>
  )
}

/**
 * S1b — 도안 판 (§8.4).
 *
 * **이 판이 보여주는 것은 그 세션의 블록 그대로다.** 첫 자리는 언제나 대표 도안이고
 * (최단 경로가 늘 같은 자리에 있다), 그 뒤는 이 세션이 이어서 내어 줄 순서 그대로다.
 * 블록이 짧으면 짧은 채로 선다 — 빈 자리를 채워 넣지 않는다.
 *
 * 카드가 카테고리 칸보다 크고 수가 적으므로, 두 번째 판이 첫 번째보다 **누르기 쉽다**:
 * 고르는 부담이 올라가지 않고 내려간다 (§6.11).
 */
function DesignBoard({
  block,
  popping,
  onPick,
}: {
  block: Block
  popping: string | null
  onPick: (paper: PaperChoice) => void
}) {
  const { t } = useLocale()

  const stems = block.papers.map((paper) =>
    subjectNameStem(paper.theme, paper.variationKey),
  )
  /* 이름 크기는 판이 정한다 — 가장 긴 이름이 한 줄에 들어가는 크기를 넷이 같이 쓴다.
     사전을 거친 뒤의 문자열로 재므로 언어를 바꾸면 그 언어의 이름으로 다시 잰다. */
  const size = nameSize(stems.map((stem) => t(`${stem}.name`)))

  return (
    <div className="flex justify-center gap-2">
      {block.papers.map((paper, index) => {
        const id = idOf(paper)
        const stem = stems[index]!

        return (
          <button
            key={id}
            type="button"
            data-testid={`design-card-${id}`}
            onClick={() => onPick(paper)}
            className="flex w-1/4 p-2"
          >
            <span
              className={`paper-card flex w-full flex-col items-center gap-1 p-4 ${
                TILT[index % TILT.length]
              } ${popping === `design-${id}` ? 'stamp-pop' : ''}`}
            >
              <span className="flex aspect-[19/10] w-full items-center justify-center">
                <DesignArt theme={paper.theme} variationKey={paper.variationKey} />
              </span>
              {/* Decision 015: this locale's name above, the other language
                  below. 도안의 이름이지 묶음의 이름이 아니다 (§8.6). */}
              <span
                data-testid="card-name"
                className={`font-display ${size} leading-tight text-ink`}
              >
                {t(`${stem}.name`)}
              </span>
              <span className="text-sm leading-tight text-ink-soft">
                {t(`${stem}.nameAlt`)}
              </span>
            </span>
          </button>
        )
      })}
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
