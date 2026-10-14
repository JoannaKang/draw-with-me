import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ARRIVING_MS } from '../AliveStage'
import { REVEAL_MS } from '../FillingBoard'
import { ARRIVAL_MS } from '../PaperArrival'
import { PickBoardProvider, usePickBoardCorner } from '../PickBoardDoor'
import { FINISH_MS, type SceneArtwork } from '../SceneBoard'
import { MIN_WATCH_MS, QUIET_MS } from '../ScratchAliveBoard'
import { ScratchFlow, nextStage, type ScratchStage } from '../ScratchFlow'
import { POP_MS } from '@/components/subjects/SubjectBoards'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { SCENE_QUIET_MS, SCENE_WAKE_WATCH_MS } from '@/lib/fill/reveal'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { categoryOfTheme } from '@/lib/subjects/categories'
import { papers, sessionPlaylist } from '@/lib/subjects/playlist'
import { sceneArtOf } from '@/lib/subjects/sceneArt'
import { silhouetteArtFor, silhouetteArtOf } from '@/lib/subjects/silhouette'
import type { ThemeSlug } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 놀이의 한 바퀴 — S1 → S2 → **SR 또는 SF** → S5 → S2 → … (scratch-loop §2.1 ·
 * scene-reveal §11 단계 4).
 *
 * 아이에게 이것은 화면 넷이 아니라 **한 장의 종이를 두고 벌어지는 일들**이고, 한 바퀴가
 * 끝나면 고르는 화면으로 **돌아가지 않는다** — 다음 종이가 저절로 온다 (인사이트 6).
 *
 * **종이마다 모드가 갈린다**: 장면 자산이 있는 도안(여섯 카테고리의 대표)은 덮인 종이가
 * 되어 긁히고, 없는 도안은 빈 종이가 되어 칠해진다. 목록도 판도 순서도 그대로다 — 그래서
 * 공룡 블록은 브라키오(긁기) → 스테고(칠하기)로 이어진다.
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

/** 지금 종이가 긁는 종이인가 — 표면이 답한다. */
const scratching = () => screen.queryByTestId('scene-surface') !== null

const surface = () =>
  measure(screen.getByTestId(scratching() ? 'scene-surface' : 'fill-surface'))

/** 지금 종이 위의 자국 수 — 두 모드가 같은 모양의 자국을 남긴다 (§2.3 획 필드). */
const strokes = () =>
  screen.getByTestId(scratching() ? 'scene-marks' : 'fill-marks').querySelectorAll(
    'path[data-colour]',
  ).length

/** 종이를 가로지르는 한 줄 — 한 줄이 종이의 16%쯤을 덮는다. */
function band(y: number) {
  const paper = surface()
  fireEvent.pointerDown(paper, at(0, y))
  fireEvent.pointerMove(paper, at(STAGE_VIEWBOX.width, y))
  fireEvent.pointerUp(paper, at(STAGE_VIEWBOX.width, y))
}

/**
 * 세 줄이면 두 모드의 임계를 다 넘는다 — 칠하기 40%, 긁기 35% (§6.1 B · §5.1 D).
 *
 * 칠하기는 손을 뗀 순간 공개가 시작되고(1.5초), 긁기는 **손이 쉰 지 1.5초** 뒤에 마무리가
 * 시작해 다시 1.5초를 흐른다 (scene-reveal §5.2 개정). 긴 쪽을 기다리면 두 모드 모두
 * 드러나 있다 — 칠한 종이에는 문이 서 있고, 긁은 종이는 손이 멈추기를 기다린다.
 */
function untilRevealed() {
  band(150)
  band(500)
  band(850)
  /* 쉼과 연출은 따로 흘린다 — 한 번에 감으면 두 번째 시계가 첫 번째 안에서 걸리지 않는다. */
  tick(Math.max(SCENE_QUIET_MS, REVEAL_MS))
  tick(FINISH_MS)
}

/**
 * 드러난 종이가 S5로 간다 — 두 모드가 다른 길로 (scene-reveal §5.5 개정 · 문 B안).
 *
 * 칠한 종이(SF)는 들린 모서리를 톡 친다. 긁은 종이(SR)에는 문이 없다 — 손이 없으면 드러난
 * 지 6초에 주인공이 스스로 깨어난다.
 */
function toStage() {
  if (scratching()) tick(SCENE_WAKE_WATCH_MS)
  else fireEvent.pointerDown(screen.getByTestId('paper-corner'))
}

/** 확정 → 종이 도착 → 긁기/칠하기 → 드러남 → S5. 한 바퀴가 S5에 닿는다. */
function playOneRound(theme: ThemeSlug = 'dinosaur', card = 'plain') {
  confirm(theme, card)
  tick(ARRIVAL_MS)
  untilRevealed()
  toStage()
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

  it('확정하면 종이가 내려온다 — 크레용 연출은 따라 그리기로 휴면이다 (§4.2)', () => {
    mountFlow()

    confirm('dinosaur')

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(screen.queryByTestId('making-scene')).toBeNull()
    expect(screen.queryByTestId('subject-boards')).toBeNull()
    /* 종이 위에 도안이 미리 보이지 않는다 — 그것이 스크래치의 전부다. */
    expect(screen.queryByTestId('scene-surface')).toBeNull()
    expect(screen.queryByTestId('fill-surface')).toBeNull()
  })

  /**
   * 덮개는 SR에서 생기는 것이 아니라 **덮인 채로 내려온다** (scene-reveal §9 S2 행).
   *
   * 크림 종이가 앉은 뒤 덮개가 따로 나타나면 0.8초 경계에서 종이가 한 번 갈아 끼워지는
   * 것으로 보인다 — 아이가 긁을 물건은 내려온 그 종이여야 한다.
   */
  it('긁는 종이는 덮인 채로 내려온다 (§9 S2 행)', () => {
    mountFlow()

    confirm('dinosaur')

    expect(screen.getByTestId('paper-arrival').className).toMatch(/play-paper-arrival-covered/)
  })

  /*
   * 칠하는 종이의 예는 나비다 — 결정 076 뒤로 공룡·동물·바다 블록의 종이는 전부 장면이라
   * 그 세 블록에는 칠하는 종이가 없다 (`sceneHeroArt.test.ts`). 자연 블록의 나비·사과가 남는다.
   */
  it('칠하는 종이는 빈 종이로 내려온다 — 현행 연출 그대로 (scratch-loop §4.2)', () => {
    mountFlow()

    confirm('butterfly')

    expect(screen.getByTestId('paper-arrival').className).not.toMatch(
      /play-paper-arrival-covered/,
    )
  })

  it('0.8초 뒤 대표 도안은 덮인 종이가 된다 (§5.6 covered)', () => {
    mountFlow()
    confirm('dinosaur')

    tick(ARRIVAL_MS)

    expect(screen.getByTestId('scene-board')).toHaveAttribute('data-phase', 'covered')
    expect(screen.getByTestId('scene-cover')).toBeInTheDocument()
    expect(screen.getByTestId('pad-row')).toBeInTheDocument()
  })

  /** 장면이 없는 도안은 현행 채움 루프 그대로다 — 한 줄도 달라지지 않는다 (§11 단계 4). */
  it('장면이 없는 도안은 빈 종이가 된다 (scratch-loop §6.7 blank)', () => {
    mountFlow()
    confirm('butterfly')

    tick(ARRIVAL_MS)

    expect(screen.getByTestId('filling-board')).toHaveAttribute('data-phase', 'blank')
    expect(screen.getByTestId('fill-surface')).toBeInTheDocument()
    expect(screen.queryByTestId('scene-board')).toBeNull()
    expect(screen.queryByTestId('scene-cover')).toBeNull()
  })

  /**
   * 긁은 종이에는 문이 없다 (scene-reveal §5.5 개정 · 문 B안, 오너 승인 2026-10-13).
   *
   * 실기기에서 아이는 들린 모서리를 몰랐고 보호자가 대신 눌렀다 — 문이 유일한 길이라
   * 막다른 관문이었다. 이제 손이 멈추면 주인공이 스스로 깨어난다.
   */
  it('긁으면 주인공이 마무리되고, 손이 멈추면 그 그림이 스스로 살아난다 (§5.2 · §5.5 · §8)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)

    untilRevealed()
    expect(screen.getByTestId('scene-board')).toHaveAttribute('data-phase', 'revealed')
    expect(screen.queryByTestId('paper-corner')).toBeNull()
    expect(screen.queryByTestId('paper-corner-label')).toBeNull()

    tick(SCENE_WAKE_WATCH_MS - 1)
    expect(screen.getByTestId('scene-board')).toBeInTheDocument()
    expect(screen.queryByTestId('scene-alive-hero')).toBeNull()

    tick(1)

    /* 주인공은 아이의 색과 함께 일어나고, 배경은 무대에 남는다 (§8). */
    expect(
      screen.getByTestId('scene-alive-hero').querySelectorAll('path[data-colour]').length,
    ).toBe(3)
    expect(screen.getByTestId('scene-alive-paper')).toBeInTheDocument()
    /* 대표 공룡의 이름표는 「브라키오사우루스」다 (§5.4 · 결정 060). */
    expect(screen.getByTestId('scratch-name')).toHaveTextContent('브라키오사우루스')
    expect(screen.getByTestId('alive-badge')).toBeInTheDocument()
  })

  /** 커버 아래에서는 깨어남의 시계도 선다 — 걷었을 때 화면이 이미 넘어가 있지 않다 (§9.4). */
  it('긁은 종이는 커버 아래에서 깨어나지 않는다 — 걷으면 남은 시간부터 (§5.5 · §9.4)', () => {
    const { rerender } = mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)
    untilRevealed()

    tick(2_000)
    rerender(
      <LocaleProvider>
        <Harness paused />
      </LocaleProvider>,
    )
    tick(10 * MIN_WATCH_MS)
    expect(screen.getByTestId('scene-board')).toHaveAttribute('data-phase', 'revealed')

    rerender(
      <LocaleProvider>
        <Harness />
      </LocaleProvider>,
    )
    tick(SCENE_WAKE_WATCH_MS - 2_000 - 1)
    expect(screen.getByTestId('scene-board')).toBeInTheDocument()

    tick(1)
    expect(screen.queryByTestId('scene-board')).toBeNull()
    expect(screen.getByTestId('scene-alive-hero')).toBeInTheDocument()
  })

  it('칠하면 드러나고, 모서리를 톡 치면 그 그림이 살아난다 (scratch-loop §6.6 · §7.1)', () => {
    mountFlow()
    confirm('butterfly')
    tick(ARRIVAL_MS)

    untilRevealed()
    expect(screen.getByTestId('filling-board')).toHaveAttribute('data-phase', 'revealed')
    /* 칠한 종이의 문은 그대로다 — 모서리와 「움직여 봐!」 (play-loop §6.7 · 결정 074). */
    expect(screen.getByTestId('paper-corner')).toBeInTheDocument()
    expect(screen.getByTestId('paper-corner-label')).toHaveTextContent('움직여 봐!')

    fireEvent.pointerDown(screen.getByTestId('paper-corner'))

    expect(
      screen.getByTestId('scratch-alive-marks').querySelectorAll('path[data-colour]').length,
    ).toBe(3)
    expect(screen.getByTestId('scratch-name')).toHaveTextContent('나비')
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
    confirm('butterfly')
    tick(ARRIVAL_MS)
    untilRevealed()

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
      Array.from(screen.getByTestId('scene-marks').querySelectorAll('path[data-colour]')).map(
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
      screen.getByTestId('scene-marks').querySelector('path[data-colour]'),
    ).toHaveAttribute('data-colour', 'red')
  })

  it('새 종이는 다시 빨강으로 시작한다 — 앞 장의 색을 물려받지 않는다 (결정 056)', () => {
    mountFlow()
    confirm('dinosaur')
    fireEvent.pointerDown(screen.getByTestId('pad-blue'))
    tick(ARRIVAL_MS)

    untilRevealed()
    toStage()
    tick(MIN_WATCH_MS)

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(padName()).toBe('빨강 · Red')
    expect(screen.getByTestId('pad-red')).toHaveAttribute('aria-pressed', 'true')

    tick(ARRIVAL_MS)
    band(150)

    /* 다음 장이 긁기든 칠하기든 같다 — 자국은 두 모드가 같은 모양으로 남긴다. */
    expect(
      screen
        .getByTestId(scratching() ? 'scene-marks' : 'fill-marks')
        .querySelector('path[data-colour]'),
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
    /* 장면 종이는 자기 배경째로 아래에 남는다 (§8). */
    expect(screen.getByTestId('scene-alive-paper')).toBeInTheDocument()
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
   * **한 세션 안에서 두 모드가 이어진다** (scene-reveal §11 단계 4).
   *
   * 자연 블록은 대표(꽃)만 장면이 있으므로 첫 장은 긁고 다음 장(나비)은 칠한다.
   * 아이 쪽 경험에 구멍이 생기지 않는 것이 이 게이트의 요구다 — 어느 쪽이든 종이가
   * 오고, 어느 쪽이든 문이 열린다 (R6').
   */
  it('대표 다음 장은 채움 루프로 갈린다 — 게이트가 모드를 정한다', () => {
    mountFlow()
    playOneRound('flower')
    expect(records()[0]!.mode).toBe('scene')

    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)

    expect(screen.getByTestId('filling-board')).toBeInTheDocument()
    expect(screen.queryByTestId('scene-board')).toBeNull()
    expect(records()[1]!.mode).toBe('silhouette')
    expect(records()[1]!.sceneSlug).toBeNull()
  })

  /**
   * **공룡 블록은 다음 장도 긁기다** (결정 076).
   *
   * 종 셋이 장면 주인공으로 다시 그려지면서 공룡 블록의 넉 장이 전부 장면이 됐다. 같은
   * 게이트가 그대로 모드를 정한다 — 화면이 아니라 자산이 바뀌었을 뿐이다.
   */
  it('공룡 대표 다음 장(스테고)도 긁는 종이다 — 종 장면의 이름으로 (결정 076)', () => {
    mountFlow()
    playOneRound('dinosaur')

    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)

    expect(screen.getByTestId('scene-board')).toBeInTheDocument()
    expect(screen.queryByTestId('filling-board')).toBeNull()
    expect(records()[1]).toMatchObject({
      theme: 'dinosaur',
      variationKey: 'stegosaurus',
      mode: 'scene',
      sceneSlug: 'dinosaur/stegosaurus',
    })
  })

  /**
   * **동물 블록도 다음 장이 긁기다** (동물 라운드 · 결정 076 계승).
   *
   * 강아지·코끼리가 장면 주인공으로 다시 그려지면서 동물 블록 석 장이 전부 장면이 됐다.
   * 화면은 바뀌지 않았다 — 같은 게이트(`paperModeOf`)가 자산을 보고 모드를 정한다.
   */
  it('고양이 다음 장(강아지)도 긁는 종이다 — 동물 블록은 전부 긁기', () => {
    mountFlow()
    playOneRound('cat')

    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)

    expect(screen.getByTestId('scene-board')).toBeInTheDocument()
    expect(screen.queryByTestId('filling-board')).toBeNull()
    expect(records()[1]).toMatchObject({
      theme: 'dog',
      variationKey: 'plain',
      mode: 'scene',
      sceneSlug: 'dog/plain',
    })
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
    untilRevealed()

    expect(screen.getByTestId('scratch-name')).toHaveTextContent('스테고사우루스 · Stegosaurus')
    expect(records()[1]!.scratch?.silhouette).toBe(
      silhouetteArtOf('dinosaur', 'stegosaurus'),
    )
  })

  it('새 종이는 빈 종이다 — 앞 장의 자국을 하나도 물려받지 않는다 (결정 056)', () => {
    mountFlow()
    /* 다음 장이 칠하는 종이인 블록 — 꽃(긁기) 다음 나비(칠하기). */
    playOneRound('flower')
    tick(MIN_WATCH_MS)
    tick(ARRIVAL_MS)

    expect(screen.getByTestId('filling-board')).toHaveAttribute('data-phase', 'blank')
    expect(strokes()).toBe(0)
    expect(screen.queryByTestId('scratch-outline')).toBeNull()
    expect(screen.queryByTestId('paper-corner')).toBeNull()
  })
})

describe('ScratchFlow — 보호자의 「고르는 판」 (§7.4 · §8.2)', () => {
  it('S5에서만 코너에 선다 — 아이가 긁던 종이를 잃는 경로가 없다', () => {
    mountFlow()
    expect(screen.queryByTestId('pick-board')).toBeNull()

    confirm('dinosaur')
    expect(screen.queryByTestId('pick-board')).toBeNull()

    tick(ARRIVAL_MS)
    expect(screen.queryByTestId('pick-board')).toBeNull()

    untilRevealed()
    expect(screen.queryByTestId('pick-board')).toBeNull()

    toStage()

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

describe('ScratchFlow — 작품 레코드 (§11.2 · §11.3 · scene-reveal §2.3)', () => {
  it('종이가 내려오는 중에는 아직 종이가 아니다 (§9.3 S2 행)', () => {
    mountFlow()

    confirm('dinosaur')

    expect(records()).toHaveLength(0)
  })

  it('긁는 종이는 장면 이름과 함께 열린다 (§2.3 신설 필드)', () => {
    mountFlow()
    confirm('fish')

    tick(ARRIVAL_MS)

    expect(records()).toHaveLength(1)
    expect(records()[0]).toMatchObject({
      theme: 'fish',
      variationKey: 'plain',
      /* 도안이 프리셋을 자체 지정한다 (결정 025 / D-30 · §8.6). */
      motion: 'swim',
      mode: 'scene',
      stage: 'filling',
      sceneSlug: 'fish/plain',
      scratch: null,
    })
  })

  it('칠하는 종이에는 장면 이름이 없다 (§2.3)', () => {
    mountFlow()
    confirm('apple')

    tick(ARRIVAL_MS)

    expect(records()[0]).toMatchObject({
      theme: 'apple',
      variationKey: 'plain',
      mode: 'silhouette',
      sceneSlug: null,
    })
  })

  it('종 장면의 종이는 종 장면 이름과 함께 열린다 (결정 076)', () => {
    mountFlow()
    confirm('dinosaur', 'triceratops')

    tick(ARRIVAL_MS)

    expect(records()[0]).toMatchObject({
      theme: 'dinosaur',
      variationKey: 'triceratops',
      mode: 'scene',
      sceneSlug: 'dinosaur/triceratops',
    })
  })

  /**
   * 판에 선 카드가 그대로 그 종이가 된다 (§7.3 자산 게이트 · §8.4).
   *
   * 자산 게이트는 이제 **판에서도** 작동한다: 자기 실루엣이 없는 소품 변주는 블록에
   * 오르지 않으므로 도안 판에 카드로도 서지 않는다. 그래서 아이가 가리킨 것과 오는
   * 종이가 갈라질 자리가 애초에 없다 — 빌려 온 실루엣이 "공 물고 오는 강아지"라
   * 불리는 일이 여기서 끝난다.
   */
  it('도안 판이 내놓은 카드는 그대로 그 종이가 된다 (§7.3 자산 게이트)', () => {
    mountFlow()
    confirm('butterfly')

    tick(ARRIVAL_MS)

    expect(records()).toHaveLength(1)
    expect(records()[0]).toMatchObject({
      theme: 'butterfly',
      variationKey: 'plain',
      motion: 'fly',
    })
    /* 거절도, 흔들림도, 빈 화면도 없다 — 종이는 그대로 아이 앞에 있다. */
    expect(screen.getByTestId('fill-surface')).toBeInTheDocument()
  })

  it('공룡은 plain이 곧 대표라 브라키오사우루스가 온다 (§8.6)', () => {
    mountFlow()
    confirm('dinosaur')

    tick(ARRIVAL_MS)
    untilRevealed()

    expect(records()[0]).toMatchObject({
      theme: 'dinosaur',
      variationKey: 'plain',
      motion: 'run',
    })
    expect(screen.getByTestId('scratch-name')).toHaveTextContent(
      '브라키오사우루스 · Brachiosaurus',
    )
  })

  it('마무리가 끝나면 그 시점의 종이가 서랍에 들어간다 (§11.2 갱신 시점)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)

    untilRevealed()

    const record = records()[0]!
    expect(record.scratch?.revealed).toBe(true)
    expect(record.scratch?.marks.length).toBe(3)
    /* `revealedAt`은 주인공 마무리가 끝난 시각이다 (§2.3). */
    expect(record.revealedAt).not.toBeNull()
  })

  it('살아나면 장면과 자국이 함께 담긴다 (§2.3)', () => {
    mountFlow()
    playOneRound('cat')

    const record = records()[0]!
    expect(record.stage).toBe('alive')
    expect(record.mode).toBe('scene')
    expect(record.sceneSlug).toBe('cat/plain')
    expect(record.scratch?.silhouette).toBe(silhouetteArtFor('cat'))
    expect(record.scratch?.marks.length).toBe(3)
  })

  it('칠한 종이는 두 겹이 함께 담긴다 (scratch-loop §11.1)', () => {
    mountFlow()
    playOneRound('apple')

    const record = records()[0]!
    expect(record.stage).toBe('alive')
    expect(record.mode).toBe('silhouette')
    expect(record.scratch?.silhouette).toBe(silhouetteArtFor('apple'))
    expect(record.scratch?.marks.length).toBe(3)
  })

  it('시계가 끝나 무대가 걷혀도 긁다 만 그대로가 남는다 (§9.3 SF blank 행)', () => {
    const { unmount } = mountFlow()
    confirm('dinosaur')
    tick(ARRIVAL_MS)
    band(150)

    unmount()

    const record = records()[0]!
    expect(record.stage).toBe('filling')
    expect(record.scratch?.marks.length).toBe(1)
    /* 마무리하지 않는다 — 아이가 하지 않은 일이 작품에 들어가지 않는다. */
    expect(record.scratch?.revealed).toBe(false)
  })

  it('한 획도 긁지 않은 종이도 그대로 한 장이다 (§11.3)', () => {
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
    /* 긁은 종이도 칠한 종이도 같은 자리로 나간다 — 전이는 모드를 묻지 않는다 (§2.3). */
    const artwork: SceneArtwork = {
      theme: 'cat',
      variationKey: null,
      silhouette: silhouetteArtFor('cat'),
      scene: sceneArtOf('cat')!,
      marks: [],
      revealed: true,
    }

    expect(nextStage(paper, { kind: 'comeAlive', artwork })).toBe(paper)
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
