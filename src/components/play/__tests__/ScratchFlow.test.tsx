import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ARRIVING_MS } from '../AliveStage'
import { REVEAL_MS } from '../FillingBoard'
import { ARRIVAL_MS } from '../PaperArrival'
import { PickBoardProvider, usePickBoardCorner } from '../PickBoardDoor'
import { MIN_WATCH_MS, QUIET_MS } from '../ScratchAliveBoard'
import { ScratchFlow, nextStage, type ScratchStage } from '../ScratchFlow'
import { POP_MS } from '@/components/subjects/SubjectBoards'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { categoryOfTheme } from '@/lib/subjects/categories'
import { papers, sessionPlaylist } from '@/lib/subjects/playlist'
import { silhouetteArtFor, silhouetteArtOf } from '@/lib/subjects/silhouette'
import type { ThemeSlug } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 단계 1의 한 바퀴 — S1 → S2 → SF → S5 → S2 → … (scratch-loop §2.1).
 *
 * 아이에게 이것은 화면 넷이 아니라 **한 장의 종이를 두고 벌어지는 일들**이고, 한 바퀴가
 * 끝나면 고르는 화면으로 **돌아가지 않는다** — 다음 종이가 저절로 온다 (인사이트 6).
 */

/**
 * 페이지가 하는 일을 그대로 (page.tsx): 보호자 스트립 코너 한 자리를 내어 주고, 놀이
 * 화면이 자기가 S5일 때만 그 자리에 「고르는 판」을 건다 (§7.4 · §8.2).
 */
function Harness({ paused = false }: { paused?: boolean }) {
  const { door, slot } = usePickBoardCorner()

  return (
    <>
      <div data-testid="guardian-corner">{door}</div>
      <PickBoardProvider value={slot}>
        <ScratchFlow paused={paused} />
      </PickBoardProvider>
    </>
  )
}

function mountFlow(paused = false) {
  return render(
    <LocaleProvider>
      <Harness paused={paused} />
    </LocaleProvider>,
  )
}

function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

/**
 * S1a 카테고리 판 → S1b 도안 판 → 확정 (session-setup §6.6 · §6.10 · scratch-loop §8.4).
 *
 * 도장 한 박자가 두 번. 첫 탭은 소재가 속한 묶음이고, 두 번째 탭이 도안이다.
 */
function confirm(theme: ThemeSlug, card = 'plain') {
  fireEvent.click(screen.getByTestId(`category-card-${categoryOfTheme(theme)}`))
  tick(POP_MS)
  fireEvent.click(screen.getByTestId(`design-card-${theme}-${card}`))
  tick(POP_MS)
}

/** 무대 한 변이 viewBox 한 칸 — jsdom에는 레이아웃이 없다. */
function measure(element: HTMLElement) {
  element.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: STAGE_VIEWBOX.width,
      bottom: STAGE_VIEWBOX.height,
      width: STAGE_VIEWBOX.width,
      height: STAGE_VIEWBOX.height,
      toJSON: () => ({}),
    }) as DOMRect

  return element
}

const at = (x: number, y: number) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: x,
  clientY: y,
})

/** 종이를 가로지르는 한 줄 — 한 줄이 종이의 16%쯤을 덮는다. */
function band(y: number) {
  const surface = measure(screen.getByTestId('fill-surface'))
  fireEvent.pointerDown(surface, at(0, y))
  fireEvent.pointerMove(surface, at(STAGE_VIEWBOX.width, y))
  fireEvent.pointerUp(surface, at(STAGE_VIEWBOX.width, y))
}

/** 세 줄이면 종이 전체 임계(40%)를 넘는다 — 손을 뗀 순간 공개가 시작된다 (§6.1 B). */
function fillUntilRevealed() {
  band(150)
  band(500)
  band(850)
  tick(REVEAL_MS)
}

/** 확정 → 종이 도착 → 칠하기 → 드러남 → 모서리 탭. 한 바퀴가 S5에 닿는다. */
function playOneRound(theme: ThemeSlug = 'dinosaur', card = 'plain') {
  confirm(theme, card)
  tick(ARRIVAL_MS)
  fillUntilRevealed()
  fireEvent.pointerDown(screen.getByTestId('paper-corner'))
}

const records = () => drawingsStore.getSnapshot()

beforeEach(() => {
  vi.useFakeTimers()
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
  drawingsStore.beginSession()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('ScratchFlow — 세션 첫 종이 (§2.1 · §8.1)', () => {
  it('S1에서 시작한다 — 아직 종이가 없다', () => {
    mountFlow()

    expect(screen.getByTestId('subject-boards')).toBeInTheDocument()
    expect(screen.queryByTestId('play-stage')).toBeNull()
  })

  it('확정하면 빈 종이가 내려온다 — 크레용 연출은 단계 2로 휴면이다 (§4.2)', () => {
    mountFlow()

    confirm('dinosaur')

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(screen.queryByTestId('making-scene')).toBeNull()
    expect(screen.queryByTestId('subject-boards')).toBeNull()
    /* 종이 위에 도안이 미리 그려져 있지 않다 — 그것이 스크래치의 전부다. */
    expect(screen.queryByTestId('fill-surface')).toBeNull()
  })

  it('0.8초 뒤 아이가 칠할 종이가 된다 (§4.4 · §6.7 blank)', () => {
    mountFlow()
    confirm('dinosaur')

    tick(ARRIVAL_MS)

    expect(screen.getByTestId('fill-surface')).toBeInTheDocument()
    expect(screen.getByTestId('filling-board')).toHaveAttribute('data-phase', 'blank')
    expect(screen.getByTestId('pad-row')).toBeInTheDocument()
  })

  it('칠하면 드러나고, 모서리를 톡 치면 그 그림이 살아난다 (§6.6 · §7.1)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)

    fillUntilRevealed()
    expect(screen.getByTestId('filling-board')).toHaveAttribute('data-phase', 'revealed')

    fireEvent.pointerDown(screen.getByTestId('paper-corner'))

    expect(
      screen.getByTestId('scratch-alive-marks').querySelectorAll('path[data-colour]').length,
    ).toBe(3)
    /* 대표 공룡의 이름표는 「브라키오사우루스」다 (§8.6 · 결정 060). */
    expect(screen.getByTestId('scratch-name')).toHaveTextContent('브라키오사우루스')
    expect(screen.getByTestId('alive-badge')).toBeInTheDocument()
  })

  /**
   * 공개된 종이와 무대에 오른 그림은 **같은 선**이다 (결정 044 · 058).
   *
   * 두 화면이 각자 굵기를 적어 두면 한쪽만 고쳐진 순간 아이 눈앞에서 선이 굵어지거나
   * 얇아진다 — 같은 그림이 무대에 오르는 것이 아니라 다시 그려진 것이 된다. 그래서
   * 렌더된 굵기를 화면 너머로 맞대어 잠근다.
   */
  it('무대에 오른 윤곽은 공개 때와 같은 굵기다 (결정 058)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)
    fillUntilRevealed()

    const widths = (testId: string) =>
      Array.from(screen.getByTestId(testId).querySelectorAll('path[data-edge]')).map(
        (path) => `${path.getAttribute('data-edge')}:${path.getAttribute('stroke-width')}`,
      )

    const revealed = widths('scratch-outline')
    expect(revealed.length).toBeGreaterThan(1)

    fireEvent.pointerDown(screen.getByTestId('paper-corner'))

    expect(widths('scratch-alive-outline')).toEqual(revealed)
  })
})

/**
 * 색 패드는 종이보다 먼저 와 있다 (§4.1 · §4.4 `arriving` 행 · D-64).
 *
 * 도구 띠에 있는 것은 **아이의 재료**이고, 종이가 내려오는 0.8초 동안 재료가 없는
 * 화면은 그 자리를 무반응으로 만든다 (§3.1 규칙 4). S2에서 패드를 누르면 그 색이
 * 집히고, 그 색이 그 종이의 첫 색이 된다.
 */
describe('ScratchFlow — 색 패드는 종이보다 먼저 와 있다 (§4.1 · D-64)', () => {
  const padName = () => screen.getByTestId('pad-colour-name').textContent

  it('종이가 내려오는 동안에도 패드 여섯이 서 있다 — 첫 자리가 집힌 채로', () => {
    mountFlow()

    confirm('dinosaur')

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(screen.getByTestId('pad-row').querySelectorAll('button')).toHaveLength(6)
    expect(screen.getByTestId('pad-red')).toHaveAttribute('aria-pressed', 'true')
    expect(padName()).toBe('빨강 · Red')
  })

  it('내려오는 중에 집은 색이 그 종이의 첫 색이 된다 (§4.3 색 패드 탭)', () => {
    mountFlow()
    confirm('dinosaur')

    fireEvent.pointerDown(screen.getByTestId('pad-blue'))
    expect(padName()).toBe('파랑 · Blue')

    tick(ARRIVAL_MS)
    band(150)

    expect(
      Array.from(screen.getByTestId('fill-marks').querySelectorAll('path[data-colour]')).map(
        (path) => path.getAttribute('data-colour'),
      ),
    ).toEqual(['blue'])
  })

  it('아무것도 집지 않았으면 빨강 그대로다 (§5.3 기본 선택 · D-54)', () => {
    mountFlow()
    confirm('dinosaur')

    tick(ARRIVAL_MS)
    band(150)

    expect(
      screen.getByTestId('fill-marks').querySelector('path[data-colour]'),
    ).toHaveAttribute('data-colour', 'red')
  })

  it('새 종이는 다시 빨강으로 시작한다 — 앞 장의 색을 물려받지 않는다 (결정 056)', () => {
    mountFlow()
    confirm('dinosaur')
    fireEvent.pointerDown(screen.getByTestId('pad-blue'))
    tick(ARRIVAL_MS)

    fillUntilRevealed()
    fireEvent.pointerDown(screen.getByTestId('paper-corner'))
    tick(MIN_WATCH_MS)

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(padName()).toBe('빨강 · Red')
    expect(screen.getByTestId('pad-red')).toHaveAttribute('aria-pressed', 'true')

    tick(ARRIVAL_MS)
    band(150)

    expect(
      screen.getByTestId('fill-marks').querySelector('path[data-colour]'),
    ).toHaveAttribute('data-colour', 'red')
  })
})

describe('ScratchFlow — 다음 종이가 저절로 온다 (§7.2 · §7.3)', () => {
  it('20초 동안 아무 일도 없으면 다음 종이가 내려온다', () => {
    mountFlow()
    playOneRound()

    tick(MIN_WATCH_MS - 1)
    expect(screen.queryByTestId('paper-arrival')).toBeNull()

    tick(1)

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    /* 앞 그림은 걸어 나가지 않는다 — 새 종이 아래에 그대로 있다 (§7.2 전환 연출). */
    expect(screen.getByTestId('alive-still')).toBeInTheDocument()
  })

  it('놀고 있는 아이에게서는 오지 않는다 — 탭이 시계를 되감는다 (§7.2 14행)', () => {
    mountFlow()
    playOneRound()

    tick(MIN_WATCH_MS - 1_000)
    fireEvent.pointerDown(screen.getByTestId('alive-stage'))
    tick(QUIET_MS - 1)

    expect(screen.queryByTestId('paper-arrival')).toBeNull()
    expect(screen.getByTestId('alive-stage')).toBeInTheDocument()

    tick(1)
    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
  })

  it('커버 아래에서는 시계가 멈춘다 — 걷었을 때 그림이 사라져 있지 않다 (§9.4)', () => {
    const { rerender } = mountFlow()
    playOneRound()

    rerender(
      <LocaleProvider>
        <Harness paused />
      </LocaleProvider>,
    )
    tick(10 * MIN_WATCH_MS)

    expect(screen.getByTestId('alive-stage')).toBeInTheDocument()
    expect(screen.getByTestId('play-flow').className).toMatch(/play-paused/)
  })

  it('「또 그리기」도 다음 종이로 간다 — 고르는 판이 아니다 (§7.4, D-57 개정)', () => {
    mountFlow()
    playOneRound()
    tick(ARRIVING_MS)

    fireEvent.click(screen.getByTestId('draw-again'))

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(screen.queryByTestId('subject-boards')).toBeNull()
  })

  /**
   * 공룡 다음에 다른 공룡이 온다 (§7.3 R1' · 결정 058).
   *
   * 원안(R3 — 같은 테마 연속 금지)은 오너 실기기 관찰로 뒤집혔다. 아이가 기대한 것은
   * 같은 묶음의 다음 그림이었고, 금지되는 것은 **같은 도안**의 연속뿐이다 (R3').
   */
  it('두 번째 종이는 같은 블록의 다음 도안이다 — 다른 공룡이 온다 (R1\' · R3\')', () => {
    mountFlow()
    playOneRound('dinosaur')

    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)

    const [firstPaper, secondPaper] = records()
    expect(firstPaper!.variationKey).toBe('plain')
    expect(secondPaper).toMatchObject({
      theme: 'dinosaur',
      variationKey: 'stegosaurus',
      /* 도안이 프리셋을 자체 지정한다 — 스테고는 걷는다 (§8.6). */
      motion: 'walk',
    })
    expect(secondPaper!.variationKey).not.toBe(firstPaper!.variationKey)

    const next = papers(sessionPlaylist(0))[1]!
    expect(secondPaper!.theme).toBe(next.theme)
    expect(secondPaper!.variationKey).toBe(next.variationKey)
  })

  /**
   * 스테고 종이는 **스테고 실루엣**으로 오려진다 (§10.1 · 결정 061).
   *
   * 종 도안이 대표의 실루엣을 빌리면 그림이 보증하지 못하는 이름이 이름표에 선다 —
   * 자산 게이트가 막는 것이 정확히 그 일이다 (§7.3).
   */
  it('종 도안은 자기 실루엣과 자기 이름으로 온다 (§10.1 · §8.6)', () => {
    mountFlow()
    playOneRound('dinosaur')

    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)
    fillUntilRevealed()

    expect(screen.getByTestId('scratch-name')).toHaveTextContent('스테고사우루스 · Stegosaurus')
    expect(records()[1]!.scratch?.silhouette).toBe(
      silhouetteArtOf('dinosaur', 'stegosaurus'),
    )
  })

  it('새 종이는 빈 종이다 — 앞 장의 자국을 하나도 물려받지 않는다 (결정 056)', () => {
    mountFlow()
    playOneRound()
    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)

    expect(screen.getByTestId('filling-board')).toHaveAttribute('data-phase', 'blank')
    expect(screen.getByTestId('fill-marks').querySelectorAll('path')).toHaveLength(0)
    expect(screen.queryByTestId('scratch-outline')).toBeNull()
    expect(screen.queryByTestId('paper-corner')).toBeNull()
  })
})

describe('ScratchFlow — 보호자의 「고르는 판」 (§7.4 · §8.2)', () => {
  it('S5에서만 코너에 선다 — 아이가 칠하던 종이를 잃는 경로가 없다', () => {
    mountFlow()
    expect(screen.queryByTestId('pick-board')).toBeNull()

    confirm('dinosaur')
    expect(screen.queryByTestId('pick-board')).toBeNull()

    tick(ARRIVAL_MS)
    expect(screen.queryByTestId('pick-board')).toBeNull()

    fillUntilRevealed()
    expect(screen.queryByTestId('pick-board')).toBeNull()

    fireEvent.pointerDown(screen.getByTestId('paper-corner'))

    const door = screen.getByTestId('pick-board')
    expect(door).toHaveTextContent('고르는 판')
    expect(screen.getByTestId('guardian-corner')).toContainElement(door)
  })

  it('탭하면 고르는 판이 뜨고, 고른 것이 다음 1번이 된다 (R5)', () => {
    mountFlow()
    playOneRound('dinosaur')

    fireEvent.pointerDown(screen.getByTestId('pick-board'))

    expect(screen.getByTestId('subject-boards')).toBeInTheDocument()
    /* 고르는 판에서는 코너의 열쇠가 내려간다 — 이미 그 판 위에 있다. */
    expect(screen.queryByTestId('pick-board')).toBeNull()

    confirm('flower')
    tick(ARRIVAL_MS)

    expect(records()).toHaveLength(2)
    expect(records()[1]!.theme).toBe('flower')
  })

  it('고르는 판으로 가도 앞 작품은 서랍에 그대로다 (§7.4 오탭 비용)', () => {
    mountFlow()
    playOneRound('dinosaur')

    fireEvent.pointerDown(screen.getByTestId('pick-board'))

    expect(records()).toHaveLength(1)
    expect(records()[0]!.stage).toBe('alive')
    expect(records()[0]!.scratch?.marks.length).toBe(3)
  })
})

describe('ScratchFlow — 작품 레코드 (§11.2 · §11.3)', () => {
  it('종이가 내려오는 중에는 아직 종이가 아니다 (§9.3 S2 행)', () => {
    mountFlow()

    confirm('dinosaur')

    expect(records()).toHaveLength(0)
  })

  it('종이가 앉으면 레코드 하나가 생긴다 — 종이당 하나 (§11.2 생성 시점)', () => {
    mountFlow()
    confirm('fish')

    tick(ARRIVAL_MS)

    expect(records()).toHaveLength(1)
    expect(records()[0]).toMatchObject({
      theme: 'fish',
      variationKey: 'plain',
      /* 도안이 프리셋을 자체 지정한다 (결정 025 / D-30 · §8.6). */
      motion: 'swim',
      level: 1,
      stage: 'filling',
      scratch: null,
    })
  })

  /**
   * 판에 선 카드가 그대로 그 종이가 된다 (§7.3 자산 게이트 · §8.4).
   *
   * 자산 게이트는 이제 **판에서도** 작동한다: 자기 실루엣이 없는 소품 변주는 블록에
   * 오르지 않으므로 도안 판에 카드로도 서지 않는다. 그래서 아이가 가리킨 것과 오는
   * 종이가 갈라질 자리가 애초에 없다 — 빌려 온 실루엣이 "공 물고 오는 강아지"라
   * 불리는 일이 여기서 끝난다.
   *
   * (판을 거치지 않고 게이트에 걸린 값이 들어오는 경우 — SX 생성물·보호자 경로 —
   * 조용히 그 소재의 plain으로 내려앉는 것은 그대로이고, `playlist.test.ts`가 본다.)
   */
  it('도안 판이 내놓은 카드는 그대로 그 종이가 된다 (§7.3 자산 게이트)', () => {
    mountFlow()
    confirm('dog')

    tick(ARRIVAL_MS)

    expect(records()).toHaveLength(1)
    expect(records()[0]).toMatchObject({
      theme: 'dog',
      variationKey: 'plain',
      motion: 'walk',
    })
    /* 거절도, 흔들림도, 빈 화면도 없다 — 종이는 그대로 아이 앞에 있다. */
    expect(screen.getByTestId('fill-surface')).toBeInTheDocument()
  })

  it('공룡은 plain이 곧 대표라 브라키오사우루스가 온다 (§8.6)', () => {
    mountFlow()
    confirm('dinosaur')

    tick(ARRIVAL_MS)
    fillUntilRevealed()

    expect(records()[0]).toMatchObject({
      theme: 'dinosaur',
      variationKey: 'plain',
      motion: 'run',
    })
    expect(screen.getByTestId('scratch-name')).toHaveTextContent(
      '브라키오사우루스 · Brachiosaurus',
    )
  })

  it('드러나면 그 시점의 종이가 서랍에 들어간다 (§11.2 갱신 시점)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)

    fillUntilRevealed()

    const record = records()[0]!
    expect(record.scratch?.revealed).toBe(true)
    expect(record.scratch?.marks.length).toBe(3)
    expect(record.revealedAt).not.toBeNull()
  })

  it('살아나면 두 겹이 함께 담긴다 (§11.1)', () => {
    mountFlow()
    playOneRound('cat')

    const record = records()[0]!
    expect(record.stage).toBe('alive')
    expect(record.scratch?.silhouette).toBe(silhouetteArtFor('cat'))
    expect(record.scratch?.marks.length).toBe(3)
  })

  it('시계가 끝나 무대가 걷혀도 그리다 만 그대로가 남는다 (§9.3 SF blank 행)', () => {
    const { unmount } = mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)
    band(150)

    unmount()

    const record = records()[0]!
    expect(record.stage).toBe('filling')
    expect(record.scratch?.marks.length).toBe(1)
    /* 공개하지 않는다 — 아이가 하지 않은 일이 작품에 들어가지 않는다. */
    expect(record.scratch?.revealed).toBe(false)
  })

  it('한 획도 긋지 않은 종이도 그대로 한 장이다 (§11.3)', () => {
    const { unmount } = mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)

    unmount()

    expect(records()).toHaveLength(1)
    /* 빈 종이로 담긴다 — 세지 않는 쪽이 오히려 "이건 그림이 아니다"라는 판정이 된다. */
    expect(records()[0]!.scratch?.marks).toEqual([])
    expect(records()[0]!.scratch?.revealed).toBe(false)
  })

  it('펼친 종이 수가 그대로 세어진다 — 자동으로 온 종이도 한 장이다 (§11.3)', () => {
    mountFlow()
    playOneRound()
    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)

    expect(records()).toHaveLength(2)
    expect(records()[1]!.id).not.toBe(records()[0]!.id)
  })
})

describe('nextStage — 잘못된 전이는 조용한 no-op', () => {
  const subject: ScratchStage = { kind: 'subject' }
  const choice = { theme: 'cat', variationKey: 'plain' } as const
  const paper: ScratchStage = { kind: 'paper', choice, sheet: 1, leaving: null }

  it('고르는 중에는 앉을 종이가 없다', () => {
    expect(nextStage(subject, { kind: 'settled' })).toBe(subject)
  })

  it('종이가 내려오는 중에는 살아날 것이 없다', () => {
    expect(
      nextStage(paper, {
        kind: 'comeAlive',
        artwork: {
          theme: 'cat',
          variationKey: null,
          silhouette: silhouetteArtFor('cat'),
          marks: [],
          revealed: true,
        },
      }),
    ).toBe(paper)
  })

  it('고르는 판은 S5에서만 열린다 (§8.2)', () => {
    expect(nextStage(paper, { kind: 'pickBoard' })).toBe(paper)
  })

  it('확정은 고르는 판에서만 받는다', () => {
    expect(nextStage(paper, { kind: 'confirm', choice, sheet: 2 })).toBe(paper)
    expect(nextStage(subject, { kind: 'confirm', choice, sheet: 2 })).toEqual({
      kind: 'paper',
      choice,
      sheet: 2,
      leaving: null,
    })
  })
})
