import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FillingBoard, REVEAL_HOLD_MS, REVEAL_MS, type ScratchArtwork } from '../FillingBoard'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import type { FillProgress } from '@/lib/fill/coverage'
import { crayonVar, type PadColour } from '@/lib/paint/palette'
import {
  IDENTITY_WIDTH,
  OUTLINE_WIDTH,
  type SilhouetteArt,
} from '@/lib/subjects/silhouette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * SF 한 화면 (scratch-loop §5.1 · §6).
 *
 * 무대에는 종이가, 도구 띠에는 패드 여섯과 이름 한 줄이 있고, 아이가 칠하는 동안 화면은
 * 아무 수도 보여 주지 않는다. 임계에 닿으면 윤곽이 스스로 그어지고 밖이 물러난다 — 같은
 * 종이 위에서, 손을 멈추지 않고.
 */

/** 무대를 두 조각 내는 대각선. 안과 밖이 둘 다 있고 손으로 셀 수 있다. */
const HALF_PATH = [
  'M 0 0',
  `C 0 0 ${STAGE_VIEWBOX.width} 0 ${STAGE_VIEWBOX.width} 0`,
  `C ${STAGE_VIEWBOX.width} 0 0 ${STAGE_VIEWBOX.height} 0 ${STAGE_VIEWBOX.height}`,
  'C 0 1000 0 0 0 0',
].join(' ')

const HALF: SilhouetteArt = {
  theme: 'dinosaur',
  silhouette: HALF_PATH,
  outlines: [HALF_PATH, 'M 300 200 C 320 190 340 200 330 220'],
}

/** 네 귀퉁이가 직선인 상자 하나 — `samplePath`가 읽는 것은 `M`과 `C`뿐이다. */
const box = (left: number, top: number, right: number, bottom: number) =>
  [
    `M ${left} ${top}`,
    `C ${left} ${top} ${right} ${top} ${right} ${top}`,
    `C ${right} ${top} ${right} ${bottom} ${right} ${bottom}`,
    `C ${right} ${bottom} ${left} ${bottom} ${left} ${bottom}`,
    'Z',
  ].join(' ')

/**
 * 종이 오른쪽 아래 구석의 작은 실루엣.
 *
 * 종이 위쪽을 아무리 칠해도 A는 0으로 있고, 그래서 임계의 두 조건을 따로 시험할 수 있다
 * (§6.1 — 둘 중 먼저 닿는 쪽).
 */
const CORNER_PATH = box(1500, 700, 1800, 900)

const CORNER: SilhouetteArt = {
  theme: 'cat',
  silhouette: CORNER_PATH,
  outlines: [CORNER_PATH, 'M 1600 780 C 1610 775 1620 780 1615 790'],
}

/** 같은 종이에 채운 점 둘 — 카와이 눈이 자산에 적히는 형식 그대로 (결정 067). */
const DOTTED: SilhouetteArt = {
  ...CORNER,
  dots: [
    { cx: 1650, cy: 790, r: 50 },
    { cx: 1720, cy: 790, r: 50 },
  ],
}

/**
 * 같은 종이에 채운 경로 둘 — 결정 076의 눈 문법 그대로 (`fills`).
 *
 * 첫째는 반사광 구멍을 둘째 서브패스로 든 눈이고, 둘째는 콧구멍이다. 점(`dots`)과 함께
 * 들고 있는 것은 렌더 순서(획 → 채움 → 점)를 한 화면에서 재기 위해서다.
 */
const FILLED: SilhouetteArt = {
  ...DOTTED,
  fills: [
    `${box(1600, 760, 1640, 820)} ${box(1606, 766, 1616, 780)}`,
    box(1700, 780, 1710, 790),
  ],
}

function mount(
  props: {
    art?: SilhouetteArt
    variationKey?: string | null
    initialColour?: PadColour
    paused?: boolean
    onProgress?: (p: FillProgress) => void
    onArtwork?: (artwork: ScratchArtwork) => void
    onComeAlive?: (artwork: ScratchArtwork) => void
  } = {},
) {
  const art = props.art ?? HALF

  const view = render(
    <LocaleProvider>
      <FillingBoard
        silhouette={art}
        theme={art.theme}
        variationKey={props.variationKey}
        initialColour={props.initialColour}
        paused={props.paused}
        onProgress={props.onProgress}
        onArtwork={props.onArtwork}
        onComeAlive={props.onComeAlive}
      />
    </LocaleProvider>,
  )

  const surface = screen.getByTestId('fill-surface')
  surface.getBoundingClientRect = () =>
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

  return { surface, view, art }
}

const at = (x: number, y: number) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: x,
  clientY: y,
})

/** 한 획 — 손을 대고, 긋고, 뗀다. */
function sweep(
  surface: HTMLElement,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  fireEvent.pointerDown(surface, at(from.x, from.y))
  fireEvent.pointerMove(surface, at(to.x, to.y))
  fireEvent.pointerUp(surface, at(to.x, to.y))
}

/** 종이를 가로지르는 한 줄. 한 줄이 종이의 약 16%를 덮는다. */
const band = (surface: HTMLElement, y: number) =>
  sweep(surface, { x: 0, y }, { x: STAGE_VIEWBOX.width, y })

function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

const marks = () => Array.from(screen.getByTestId('fill-marks').querySelectorAll('path'))
const phase = () => screen.getByTestId('filling-board').getAttribute('data-phase')
const outlines = () =>
  Array.from(screen.queryByTestId('scratch-outline')?.querySelectorAll('path[data-edge]') ?? [])
const dots = () =>
  Array.from(screen.queryByTestId('scratch-outline')?.querySelectorAll('circle') ?? [])
const fills = () =>
  Array.from(screen.queryByTestId('scratch-outline')?.querySelectorAll('path[data-fill]') ?? [])

beforeEach(() => {
  vi.useFakeTimers()
  localeStore.reset()
  localeStore.set('ko')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('FillingBoard — blank (scratch-loop §5.1)', () => {
  it('puts a blank sheet on the stage and the six pads in the tool strip', () => {
    mount()

    expect(screen.getByTestId('play-stage')).toBeInTheDocument()
    expect(screen.getByTestId('fill-surface')).toBeInTheDocument()
    expect(screen.getByTestId('pad-row').querySelectorAll('button')).toHaveLength(6)
    expect(screen.getByTestId('pad-colour-name')).toHaveTextContent('빨강 · Red')
    expect(marks()).toHaveLength(0)
  })

  it('shows nothing of the picture, the name or the door before the reveal (§6.6)', () => {
    const { surface } = mount()

    band(surface, 150)

    expect(phase()).toBe('blank')
    expect(screen.queryByTestId('scratch-outline')).toBeNull()
    expect(screen.queryByTestId('scratch-name')).toBeNull()
    expect(screen.queryByTestId('paper-corner')).toBeNull()
    expect(screen.queryByTestId('fill-marks-outside')).toBeNull()
  })

  it('paints in the pad that is in hand, and in the one picked up next', () => {
    const { surface } = mount()

    sweep(surface, { x: 300, y: 300 }, { x: 400, y: 300 })

    fireEvent.pointerDown(screen.getByTestId('pad-purple'))
    expect(screen.getByTestId('pad-colour-name')).toHaveTextContent('보라 · Purple')

    fireEvent.pointerDown(surface, at(700, 700))
    fireEvent.pointerMove(surface, at(800, 700))

    expect(marks().map((path) => path.getAttribute('stroke'))).toEqual([
      crayonVar('red'),
      crayonVar('purple'),
    ])
  })

  /**
   * 종이가 오는 동안(S2) 아이가 이미 색을 집었다면 그 색으로 시작한다 (§4.1 · D-64).
   *
   * 이 보드는 그 색을 **처음 상태로만** 받는다 — 이후 어느 패드가 집혀 있는지는 이
   * 종이의 일이고, 밖에서 다시 정해 주지 않는다.
   */
  it('starts in the pad picked while the paper was still coming (§4.3)', () => {
    const { surface } = mount({ initialColour: 'blue' })

    expect(screen.getByTestId('pad-colour-name')).toHaveTextContent('파랑 · Blue')

    sweep(surface, { x: 300, y: 300 }, { x: 400, y: 300 })

    expect(marks().map((path) => path.getAttribute('stroke'))).toEqual([crayonVar('blue')])
  })

  it('tallies what has been covered, without showing any of it', () => {
    const onProgress = vi.fn<(p: FillProgress) => void>()
    const { surface } = mount({ onProgress })

    fireEvent.pointerDown(surface, at(200, 200))
    fireEvent.pointerMove(surface, at(600, 200))

    expect(onProgress).toHaveBeenCalled()
    const latest = onProgress.mock.lastCall?.[0]
    expect(latest?.overall).toBeGreaterThan(0)
    expect(latest?.overall).toBeLessThan(1)
    expect(latest?.inside).toBeGreaterThan(0)

    // 화면에는 그 수를 비추는 것이 하나도 없다 (§6.1 마지막 항 · §5.5).
    expect(screen.queryByTestId('fill-progress')).toBeNull()
  })

  it('keeps the tally rising as the paper fills, and never counts a place twice', () => {
    const onProgress = vi.fn<(p: FillProgress) => void>()
    const { surface } = mount({ onProgress })

    fireEvent.pointerDown(surface, at(200, 200))
    fireEvent.pointerMove(surface, at(600, 200))
    const first = onProgress.mock.lastCall?.[0].overall ?? 0

    fireEvent.pointerMove(surface, at(200, 200))
    const back = onProgress.mock.lastCall?.[0].overall ?? 0
    expect(back).toBe(first)

    fireEvent.pointerMove(surface, at(200, 600))
    expect(onProgress.mock.lastCall?.[0].overall ?? 0).toBeGreaterThan(first)
  })

  it('stands still under the pause cover (§9.4)', () => {
    const { container } = render(
      <LocaleProvider>
        <FillingBoard silhouette={HALF} theme="dinosaur" paused />
      </LocaleProvider>,
    )

    expect(container.querySelector('.play-paused')).not.toBeNull()
  })
})

describe('FillingBoard — 활동 시계 t (§6.1 · §9.4)', () => {
  it('does not start counting before the first mark — a blank sheet never reveals', () => {
    const { surface } = mount({ art: CORNER })

    /* 종이 앞에서 오래 아무것도 하지 않았다. 임계는 그 시간만큼 내려오지 않는다. */
    tick(600_000)

    band(surface, 150)
    band(surface, 450)

    expect(phase()).toBe('blank')
  })

  it('lets the threshold come down as the child keeps at it (§6.1의 하강)', () => {
    const { surface } = mount({ art: CORNER })

    band(surface, 150)
    band(surface, 450)
    expect(phase()).toBe('blank')

    /* 3분이 지나면 b(t)는 20%까지 내려와 있다 — 이미 칠한 32%가 그것을 넘는다. */
    tick(200_000)
    sweep(surface, { x: 100, y: 300 }, { x: 200, y: 300 })

    expect(phase()).toBe('revealing')
  })

  it('stops the clock under the cover and picks it up again after (§9.4)', () => {
    const { surface, view } = mount({ art: CORNER })

    band(surface, 150)
    band(surface, 450)

    view.rerender(
      <LocaleProvider>
        <FillingBoard silhouette={CORNER} theme="cat" paused />
      </LocaleProvider>,
    )
    tick(200_000)
    view.rerender(
      <LocaleProvider>
        <FillingBoard silhouette={CORNER} theme="cat" />
      </LocaleProvider>,
    )

    /* 정지 중에 흐른 3분은 임계를 내리지 않았다 — 아이가 하지 않은 일이다. */
    sweep(surface, { x: 100, y: 300 }, { x: 200, y: 300 })
    expect(phase()).toBe('blank')

    /* 다시 아이의 시간이 흐르면 임계는 그때부터 이어서 내려온다. */
    tick(200_000)
    sweep(surface, { x: 100, y: 600 }, { x: 200, y: 600 })
    expect(phase()).toBe('revealing')
  })
})

describe('FillingBoard — 임계와 한 박자 (§6.3)', () => {
  it('waits for the hand to come off the paper before the sheet changes', () => {
    const { surface } = mount({ art: CORNER })

    fireEvent.pointerDown(surface, at(1400, 750))
    fireEvent.pointerMove(surface, at(1900, 750))

    /* 임계는 이미 넘었지만 손이 아직 종이 위에 있다. */
    expect(phase()).toBe('blank')

    fireEvent.pointerUp(surface, at(1900, 750))
    expect(phase()).toBe('revealing')
  })

  it('goes ahead after 1.5s if the hand never comes off', () => {
    const { surface } = mount({ art: CORNER })

    fireEvent.pointerDown(surface, at(1400, 750))
    fireEvent.pointerMove(surface, at(1900, 750))

    tick(REVEAL_HOLD_MS - 1)
    expect(phase()).toBe('blank')

    tick(1)
    expect(phase()).toBe('revealing')
  })

  it('does nothing at all before the threshold', () => {
    const { surface } = mount({ art: CORNER })

    band(surface, 150)
    tick(REVEAL_HOLD_MS * 4)

    expect(phase()).toBe('blank')
    expect(screen.queryByTestId('scratch-outline')).toBeNull()
  })

  it('holds the reveal back while the cover is down, and lets it through after', () => {
    const { surface, view } = mount({ art: CORNER })

    fireEvent.pointerDown(surface, at(1400, 750))
    fireEvent.pointerMove(surface, at(1900, 750))

    view.rerender(
      <LocaleProvider>
        <FillingBoard silhouette={CORNER} theme="cat" paused />
      </LocaleProvider>,
    )
    tick(REVEAL_HOLD_MS * 3)
    expect(phase()).toBe('blank')

    view.rerender(
      <LocaleProvider>
        <FillingBoard silhouette={CORNER} theme="cat" />
      </LocaleProvider>,
    )
    tick(REVEAL_HOLD_MS)
    expect(phase()).toBe('revealing')
  })

  it('reveals once and only once (§6.5)', () => {
    const { surface } = mount({ art: CORNER })

    fireEvent.pointerDown(surface, at(1400, 750))
    fireEvent.pointerMove(surface, at(1900, 850))
    fireEvent.pointerUp(surface, at(1900, 850))
    tick(REVEAL_MS)
    expect(phase()).toBe('revealed')

    band(surface, 150)
    band(surface, 450)
    band(surface, 750)
    tick(REVEAL_MS * 3)

    expect(phase()).toBe('revealed')
    expect(screen.getAllByTestId('scratch-outline')).toHaveLength(1)
  })
})

/** 임계를 확실히 넘긴 종이 하나 — 공개가 시작된 자리에서 시험이 시작된다. */
function reveal(props: Parameters<typeof mount>[0] = {}) {
  const mounted = mount({ art: CORNER, ...props })

  fireEvent.pointerDown(mounted.surface, at(1400, 750))
  fireEvent.pointerMove(mounted.surface, at(1900, 750))
  fireEvent.pointerUp(mounted.surface, at(1900, 750))

  return mounted
}

describe('FillingBoard — 공개 연출 (§6.3)', () => {
  it('경계는 OUTLINE_WIDTH, 정체성 획은 IDENTITY_WIDTH로 긋는다 (결정 058)', () => {
    reveal()

    const drawn = outlines()
    expect(drawn).toHaveLength(CORNER.outlines.length)
    expect(drawn[0].getAttribute('data-edge')).toBe('boundary')
    expect(Number(drawn[0].getAttribute('stroke-width'))).toBe(OUTLINE_WIDTH)
    expect(drawn[1].getAttribute('data-edge')).toBe('identity')
    expect(Number(drawn[1].getAttribute('stroke-width'))).toBe(IDENTITY_WIDTH)
  })

  /**
   * 채운 점은 획이 아니다 (결정 067).
   *
   * 카와이 눈은 30단위 선으로 감을 수 없는 덩어리라 자산이 원으로 적는다. 같은 잉크,
   * 같은 레이어에 오르되 **획이 다 그어진 뒤에** 톡 나타난다 — 그어지는 것과 찍히는
   * 것은 같은 몸짓이 아니다.
   */
  it('drops the filled dots into the same layer as the strokes (결정 067)', () => {
    reveal({ art: DOTTED })

    const drawn = dots()
    expect(drawn).toHaveLength(2)
    expect(drawn[0].getAttribute('cx')).toBe('1650')
    expect(drawn[0].getAttribute('cy')).toBe('790')
    expect(drawn[0].getAttribute('r')).toBe('50')
    expect(drawn[0]).toHaveClass('play-scratch-dot')
  })

  it('pops the dots after the last stroke is drawn (결정 067)', () => {
    reveal({ art: DOTTED })

    for (const dot of dots()) {
      expect(dot).toHaveClass('play-scratch-dot-pop')
      expect(dot).not.toHaveClass('play-scratch-join')
    }
  })

  it('draws nothing extra for an art with no dots — 옛 도안의 화면은 그대로다', () => {
    reveal()

    expect(dots()).toHaveLength(0)
    expect(fills()).toHaveLength(0)
  })

  /**
   * 채운 경로 (결정 076) — 점과 같은 잉크, 같은 몸짓, **짝수-홀수 채움**.
   *
   * 눈의 반사광은 같은 path의 둘째 서브패스가 뚫는 구멍이라, 채움 규칙이 nonzero로
   * 새면 구멍이 메워져 반사광 없는 눈이 된다.
   */
  it('fills the closed paths with the ink, evenodd, popping like the dots (결정 076)', () => {
    reveal({ art: FILLED })

    const drawn = fills()
    expect(drawn).toHaveLength(2)
    expect(drawn[0].getAttribute('d')).toBe(FILLED.fills?.[0])
    for (const one of drawn) {
      expect(one).toHaveAttribute('fill-rule', 'evenodd')
      expect(one).toHaveClass('play-scratch-dot')
      expect(one).toHaveClass('play-scratch-dot-pop')
    }
  })

  /** 생략 힌트(`minorOutlines`)는 카드만의 것이다 — 공개는 자산의 획을 전부 긋는다. */
  it('draws every outline even when the art marks some as minor (카드 전용 힌트)', () => {
    reveal({ art: { ...FILLED, minorOutlines: [1] } })

    expect(outlines()).toHaveLength(FILLED.outlines.length)
  })

  it('layers outlines, then fills, then dots (결정 076)', () => {
    reveal({ art: FILLED })

    const order = Array.from(
      screen.getByTestId('scratch-outline').querySelectorAll('path[data-edge], path[data-fill], circle'),
    ).map((node) =>
      node.tagName === 'circle' ? 'dot' : node.hasAttribute('data-fill') ? 'fill' : 'outline',
    )
    expect(order).toEqual(['outline', 'outline', 'fill', 'fill', 'dot', 'dot'])
  })

  it('starts every piece of the outline at once — no stagger (§6.3 윤곽)', () => {
    reveal()

    for (const path of outlines()) {
      expect(path).toHaveClass('play-scratch-join')
    }
  })

  it('sinks the colour outside the silhouette instead of taking it away (§6.3 물러남)', () => {
    const { surface } = reveal()

    /* 밖에 그은 자국이 아래 겹에 그대로 있다 — 삭제도, 완전 투명도 아니다. */
    const outside = screen.getByTestId('fill-marks-outside')
    expect(outside.querySelectorAll('path').length).toBeGreaterThan(0)
    expect(screen.getByTestId('fill-marks').getAttribute('clip-path')).toMatch(/^url\(#/)

    /* 안쪽 겹은 같은 자국을 clip 하나로만 가른다 — 좌표가 잘리지 않는다. */
    expect(screen.getByTestId('fill-marks').querySelectorAll('path')).toHaveLength(
      outside.querySelectorAll('path').length,
    )
    expect(surface).toBeInTheDocument()
  })

  it('calls the subject by the name the dictionary already had (§6.4)', () => {
    reveal({ art: { ...CORNER, theme: 'cat' } })

    expect(screen.getByTestId('scratch-name')).toHaveTextContent('고양이 · Cat')
  })

  /**
   * 대표 공룡만 테마 이름이 아니다 (결정 060 — 오너 확답).
   *
   * 종 셋과 나란히 서는 자리라 개체 이름이 있어야 이름표가 어휘 노출 장치로 돈다.
   * 무리 이름 "공룡"은 S1a 카드가 계속 부른다 (§8.6).
   */
  it('calls the lead dinosaur 브라키오사우루스 (§8.6 · 결정 060)', () => {
    reveal({ art: { ...CORNER, theme: 'dinosaur' } })

    expect(screen.getByTestId('scratch-name')).toHaveTextContent(
      '브라키오사우루스 · Brachiosaurus',
    )
  })

  it('calls a species design by its own name (결정 061)', () => {
    reveal({ art: { ...CORNER, theme: 'dinosaur' }, variationKey: 'stegosaurus' })

    expect(screen.getByTestId('scratch-name')).toHaveTextContent('스테고사우루스 · Stegosaurus')
  })

  it('uses the variation name when the paper came from a variation card (§6.4)', () => {
    reveal({ art: { ...CORNER, theme: 'dinosaur' }, variationKey: 'football' })

    expect(screen.getByTestId('scratch-name')).toHaveTextContent(
      '축구하는 공룡 · Dinosaur playing football',
    )
  })

  it('never blocks the hand — the child keeps painting through the reveal (§3.3)', () => {
    const { surface } = reveal()
    const before = marks().length

    expect(phase()).toBe('revealing')
    sweep(surface, { x: 200, y: 200 }, { x: 500, y: 200 })

    expect(marks().length).toBeGreaterThan(before)
    expect(phase()).toBe('revealing')
  })

  it('settles into revealed within 1.5s (§6.3 총 1.5초 안)', () => {
    reveal()

    tick(REVEAL_MS - 1)
    expect(phase()).toBe('revealing')

    tick(1)
    expect(phase()).toBe('revealed')
  })
})

describe('FillingBoard — revealed (§6.5 · §6.6)', () => {
  it('opens the door the moment the reveal is over, and not before', () => {
    reveal()
    expect(screen.queryByTestId('paper-corner')).toBeNull()

    tick(REVEAL_MS)

    expect(screen.getByTestId('paper-corner')).toBeInTheDocument()
    expect(screen.getByTestId('paper-corner')).toHaveAccessibleName('움직여 봐!')
    /* 크림 종이 자신의 모서리다 — 덮개의 뒷면(크림)이 아니라 종이의 뒷면 톤. */
    expect(screen.getByTestId('paper-corner')).not.toHaveClass('play-paper-corner-on-cover')
    expect(screen.getByTestId('paper-corner-label')).toBeInTheDocument()
    expect(screen.getByTestId('play-stage')).toContainElement(
      screen.getByTestId('paper-corner-label'),
    )
  })

  it('keeps the name on the paper after the reveal (§6.4 — S5까지 따라간다)', () => {
    reveal()
    tick(REVEAL_MS)

    expect(screen.getByTestId('scratch-name')).toBeInTheDocument()
  })

  it('lifts the corner one more notch once the silhouette is mostly filled (§6.6)', () => {
    const { surface } = reveal()
    tick(REVEAL_MS)

    expect(screen.getByTestId('paper-corner')).not.toHaveClass('play-paper-corner-lifted')

    /* 실루엣 안을 마저 칠한다 — A가 85%를 넘는 순간 한 단 더 들린다. */
    band(surface, 750)
    band(surface, 880)

    expect(screen.getByTestId('paper-corner')).toHaveClass('play-paper-corner-lifted')
  })

  it('keeps splitting new marks by the boundary (§6.5 3행)', () => {
    const { surface } = reveal()
    tick(REVEAL_MS)

    const before = marks().length
    /* 경계를 가로지르는 한 획 — 안은 진하게, 밖은 물러난 톤으로 갈린다. */
    sweep(surface, { x: 1300, y: 800 }, { x: 1700, y: 800 })

    expect(marks().length).toBeGreaterThan(before)
    expect(screen.getByTestId('fill-marks').getAttribute('clip-path')).toMatch(/^url\(#/)
    expect(screen.getByTestId('fill-marks-outside').querySelectorAll('path')).toHaveLength(
      marks().length,
    )
  })

  it('goes through the door once, with the paper as it stands', () => {
    const onComeAlive = vi.fn<(artwork: ScratchArtwork) => void>()
    const { surface } = reveal({ onComeAlive, variationKey: 'hat' })
    tick(REVEAL_MS)

    sweep(surface, { x: 200, y: 200 }, { x: 500, y: 200 })

    fireEvent.pointerDown(screen.getByTestId('paper-corner'))
    fireEvent.pointerDown(screen.getByTestId('paper-corner-label'))

    expect(onComeAlive).toHaveBeenCalledTimes(1)
    const artwork = onComeAlive.mock.lastCall?.[0]
    expect(artwork?.theme).toBe('cat')
    expect(artwork?.variationKey).toBe('hat')
    expect(artwork?.silhouette).toBe(CORNER)
    expect(artwork?.revealed).toBe(true)
    expect(artwork?.marks.length).toBe(marks().length)
    expect(artwork?.marks[0].colour).toBe('red')
  })
})

describe('FillingBoard — 서랍이 보고 있다 (§11.2 갱신 시점)', () => {
  it('자국이 늘어날 때마다 지금 종이를 넘긴다 — 언제 멈춰도 그 시점까지 (PRD 4.2)', () => {
    const onArtwork = vi.fn<(artwork: ScratchArtwork) => void>()
    const { surface } = mount({ art: CORNER, onArtwork, variationKey: 'hat' })

    sweep(surface, { x: 200, y: 200 }, { x: 600, y: 200 })

    const paper = onArtwork.mock.lastCall?.[0]
    expect(paper?.theme).toBe('cat')
    expect(paper?.variationKey).toBe('hat')
    expect(paper?.marks.length).toBeGreaterThan(0)
    /* 아직 색 뭉치다 — 갤러리는 구분하되 판정하지 않는다 (§11.2). */
    expect(paper?.revealed).toBe(false)
  })

  it('공개도 갱신이다 — 자국이 늘지 않아도 종이가 달라졌다', () => {
    const onArtwork = vi.fn<(artwork: ScratchArtwork) => void>()
    reveal({ onArtwork })

    /* 손을 뗀 순간 윤곽이 그어지기 시작한다 — 아직 공개가 끝난 것은 아니다 (§9.3). */
    expect(phase()).toBe('revealing')
    expect(onArtwork.mock.lastCall?.[0].revealed).toBe(false)

    tick(REVEAL_MS)

    expect(onArtwork.mock.lastCall?.[0].revealed).toBe(true)
  })
})
