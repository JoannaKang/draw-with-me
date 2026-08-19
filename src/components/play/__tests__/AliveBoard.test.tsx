import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AliveBoard, ARRIVING_MS } from '../AliveBoard'
import type { PaintedArtwork } from '../PaintingBoard'
import type { TracedArtwork } from '../TracingSurface'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { crayonVar } from '@/lib/paint/palette'
import { DINOSAUR_COLOURING } from '@/lib/subjects/colouringArt/dinosaur'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'
import { MOTION_PRESETS, type MotionPreset } from '@/lib/subjects/themes'

/** S3이 남긴 겹 — 한 획을 반쯤 그었고, 여백에 자국 하나가 있다. */
const traced: TracedArtwork = {
  art: DINOSAUR_TRACING,
  trails: ['M 200 900 L 400 900'],
  strokes: [
    { spans: [{ start: 0, end: 0.5 }], complete: false },
    { spans: [], complete: false },
    { spans: [], complete: false },
    { spans: [], complete: false },
  ],
}

/** 아이가 만든 것 전부 — 세 겹 (§8.3). */
const painted: PaintedArtwork = {
  colouring: DINOSAUR_COLOURING,
  traced,
  fills: [{ slug: 'back', colour: 'green' }],
  marks: [{ d: 'M 80 930 L 280 930', colour: 'orange' }],
}

function mount(motion: MotionPreset = 'run', onDrawAgain: () => void = () => undefined) {
  render(
    <LocaleProvider>
      <AliveBoard painted={painted} motion={motion} onDrawAgain={onDrawAgain} />
    </LocaleProvider>,
  )
}

/** 등장이 끝나 `alive`가 될 때까지 (§7.6). */
function settle() {
  act(() => {
    vi.advanceTimersByTime(ARRIVING_MS)
  })
}

/**
 * 애니메이션 하나가 끝났다 — 아이 손이 아니라 시간이 하는 일.
 *
 * jsdom에는 `document.onanimationend`가 없어서 React가 벤더 접두사 이름으로 이벤트를
 * 듣는다(실기기에서는 `animationend`). 두 이름을 다 쏘면 어느 쪽에 걸려 있든 끝난 것이
 * 되므로, 이 사정이 컴포넌트로 새지 않는다.
 */
function finishAnimation(node: HTMLElement) {
  fireEvent(node, new Event('animationend', { bubbles: true }))
  fireEvent(node, new Event('webkitAnimationEnd', { bubbles: true }))
}

const stage = () => screen.getByTestId('alive-stage')
const artwork = () => screen.getByTestId('alive-artwork')
/** 대답이 얹히는 겹. 언제나 있고, 대답 중에만 프리셋 클래스를 입는다. */
const answer = () => screen.getByTestId('alive-answer')

beforeEach(() => {
  localeStore.reset()
  localeStore.set('ko')
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('AliveBoard — 아이가 칠한 그대로 (play-loop §7.2)', () => {
  it('carries the three layers as one thing that moves (§7.3 소품)', () => {
    mount()

    const lump = artwork()
    expect(lump).toContainElement(screen.getByTestId('alive-fills'))
    expect(lump).toContainElement(screen.getByTestId('traced-layer'))
    expect(lump).toContainElement(screen.getByTestId('alive-marks'))
    // 그 덩어리가 통째로 움직인다 — 겹마다 따로 놀지 않는다.
    expect(screen.getByTestId('alive-motion')).toContainElement(lump)
  })

  it('puts the colour back exactly where the child put it, in that colour', () => {
    mount()

    const fill = screen.getByTestId('alive-fills').querySelector('path')
    expect(fill).toHaveAttribute('fill', crayonVar('green'))
    expect(fill).toHaveAttribute(
      'd',
      DINOSAUR_COLOURING.regions.find((region) => region.slug === 'back')?.d,
    )
  })

  it('keeps the marks made on the bare paper, tidying nothing away', () => {
    mount()

    const marks = screen.getByTestId('alive-marks').querySelectorAll('path')
    expect(marks).toHaveLength(1)
    expect(marks[0]).toHaveAttribute('d', 'M 80 930 L 280 930')
    expect(marks[0]).toHaveAttribute('stroke', crayonVar('orange'))
  })

  it('stands on a stage of its own — a still one, never a scrolling one', () => {
    mount('swim')

    const backdrop = screen.getByTestId('alive-backdrop')
    expect(backdrop).toHaveAttribute('data-backdrop', 'water')
    expect(backdrop.className).not.toContain('play-alive-travel')
    // 배경은 작품 밖이다 — 함께 움직이지 않는다 (§7.3 금지).
    expect(artwork()).not.toContainElement(backdrop)
  })

  it.each([
    ['walk', 'grass'],
    ['run', 'grass'],
    ['bounce', 'grass'],
    ['fly', 'cloud'],
  ] as const)('gives %s its own hand-drawn stage (%s)', (motion, backdrop) => {
    mount(motion)

    expect(screen.getByTestId('alive-backdrop')).toHaveAttribute('data-backdrop', backdrop)
  })
})

describe('AliveBoard — 등장 (play-loop §7.1 · §7.6 `arriving`)', () => {
  it('stamps the badge on, and it is not part of the artwork', () => {
    mount()

    const badge = screen.getByTestId('alive-badge')
    expect(badge).toHaveTextContent('살아났다!')
    expect(artwork()).not.toContainElement(badge)
    expect(screen.getByTestId('play-stage')).toContainElement(badge)
  })

  it('says it in the dictionary’s words, whichever language is on', () => {
    mount()
    act(() => {
      localeStore.set('en-GB')
    })

    expect(screen.getByTestId('alive-badge')).toHaveTextContent("It's alive!")
  })

  it('leaves the tool strip empty until the arrival is over (§7.6)', () => {
    mount()

    expect(screen.queryByTestId('draw-again')).not.toBeInTheDocument()

    settle()

    expect(screen.getByTestId('draw-again')).toBeInTheDocument()
  })
})

describe('AliveBoard — 동작 프리셋 (play-loop §7.3)', () => {
  it.each(MOTION_PRESETS)('gives %s its own loop, on the whole artwork', (motion) => {
    mount(motion)

    expect(screen.getByTestId('alive-motion')).toHaveClass(`play-alive-travel-${motion}`)
    expect(screen.getByTestId('alive-step')).toHaveClass(`play-alive-step-${motion}`)
  })
})

describe('AliveBoard — 탭 반응 (play-loop §7.4)', () => {
  it('answers a touch anywhere on the stage, the moment it lands', () => {
    mount()

    expect(answer()).not.toHaveClass('play-alive-react-run')

    fireEvent.pointerDown(stage())

    expect(answer()).toHaveClass('play-alive-react-run')
  })

  it('does not wait for the finger to come up again (지연 0)', () => {
    mount()

    fireEvent.click(stage())

    expect(answer()).not.toHaveClass('play-alive-react-run')
  })

  it('starts the answer over on a second touch rather than queueing it', () => {
    mount()

    fireEvent.pointerDown(stage())
    const first = answer().getAttribute('data-answer')

    fireEvent.pointerDown(stage())

    expect(answer().getAttribute('data-answer')).not.toEqual(first)
    expect(answer()).toHaveClass('play-alive-react-run')
  })

  it('answers the same way every time — one reaction per preset', () => {
    mount('fly')

    fireEvent.pointerDown(stage())
    expect(answer()).toHaveClass('play-alive-react-fly')

    fireEvent.pointerDown(stage())
    expect(answer()).toHaveClass('play-alive-react-fly')
  })

  it('leaves the loop running underneath, so nothing jumps (위치 연속성)', () => {
    mount()

    const travelling = screen.getByTestId('alive-motion')
    const stepping = screen.getByTestId('alive-step')

    fireEvent.pointerDown(stage())
    fireEvent.pointerDown(stage())

    // 대답만 다시 시작한다 — 여행과 걸음은 같은 요소 그대로라 되감기지 않는다.
    expect(screen.getByTestId('alive-motion')).toBe(travelling)
    expect(screen.getByTestId('alive-step')).toBe(stepping)
  })

  it('goes back to the loop when the answer is over, rebuilding nothing', () => {
    mount()

    fireEvent.pointerDown(stage())
    const drawing = artwork()
    finishAnimation(answer())

    expect(answer()).not.toHaveClass('play-alive-react-run')
    expect(artwork()).toBe(drawing)
  })

  it('takes the touch on the stage, not on the drawing (움직이는 표적 조준 금지)', () => {
    mount()

    expect(stage()).toContainElement(artwork())
  })
})

describe('AliveBoard — 나가는 문 (play-loop §7.5 · D-57)', () => {
  it('has one door, in the middle of the tool strip', () => {
    mount()
    settle()

    const again = screen.getByTestId('draw-again')
    expect(again).toHaveTextContent('또 그리기')
    expect(screen.getByTestId('play-tool-strip')).toContainElement(again)
  })

  it('goes through on a single tap, however many follow', () => {
    const onDrawAgain = vi.fn()
    mount('run', onDrawAgain)
    settle()

    const again = screen.getByTestId('draw-again')
    fireEvent.click(again)
    fireEvent.click(again)
    fireEvent.click(again)

    expect(onDrawAgain).toHaveBeenCalledTimes(1)
  })

  it('does not render 「그만 보기」 at all (D-57)', () => {
    mount()
    settle()

    expect(screen.queryByText(/그만/)).not.toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('says nothing but the one message and the name of the door (§7.1 · §10.1)', () => {
    mount()
    settle()

    const words = screen
      .getAllByText(/./)
      .map((node) => node.textContent ?? '')
      .join(' ')

    expect(words).toContain('살아났다!')
    expect(words).toContain('또 그리기')
    expect(words).not.toMatch(/잘|참|멋|별|점|\d/)
  })
})
