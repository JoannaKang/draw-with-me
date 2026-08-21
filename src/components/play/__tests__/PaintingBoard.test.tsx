import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PaintingBoard } from '../PaintingBoard'
import type { TracedArtwork } from '../TracingSurface'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { crayonVar } from '@/lib/paint/palette'
import { regionShapes } from '@/lib/paint/regions'
import { DINOSAUR_COLOURING } from '@/lib/subjects/colouringArt/dinosaur'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/** 무대 한 변이 viewBox 한 칸 — 테스트가 판정이 볼 좌표를 그대로 쓴다. */
function mountBoard(onComeAlive: () => void = () => undefined, traced?: TracedArtwork) {
  render(
    <LocaleProvider>
      <PaintingBoard
        colouring={DINOSAUR_COLOURING}
        traced={traced ?? null}
        onComeAlive={onComeAlive}
      />
    </LocaleProvider>,
  )

  const surface = screen.getByTestId('paint-surface')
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

  return surface
}

const shapes = regionShapes(DINOSAUR_COLOURING.regions)

/** 영역의 무게중심 — 이 자산의 영역은 볼록에 가까워 그대로 안쪽 한 점이다. */
function middleOf(slug: string): StagePoint {
  const polygon = shapes.find((shape) => shape.slug === slug)?.polygon ?? []
  return {
    x: polygon.reduce((sum, point) => sum + point.x, 0) / polygon.length,
    y: polygon.reduce((sum, point) => sum + point.y, 0) / polygon.length,
  }
}

/** 무대 안, 어느 영역에도 들지 않는 자리 — 종이의 여백 (§6.5). */
const BARE_PAPER: StagePoint = { x: 80, y: 930 }

/** S3이 남기고 간 종이 한 장 (§8.3 겹 ①·②). */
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

const at = (point: StagePoint) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: point.x,
  clientY: point.y,
})

/** 톡 한 번 — 탭이든 문지르기든 구분하지 않는다 (§6.2 1항). */
function touch(surface: HTMLElement, point: StagePoint) {
  fireEvent.pointerDown(surface, at(point))
  fireEvent.pointerUp(surface, at(point))
}

/** 한 점에서 다른 점으로 그으면서 지나간다. */
function drag(surface: HTMLElement, from: StagePoint, to: StagePoint) {
  fireEvent.pointerDown(surface, at(from))
  for (let step = 1; step <= 20; step += 1) {
    fireEvent.pointerMove(
      surface,
      at({
        x: from.x + ((to.x - from.x) * step) / 20,
        y: from.y + ((to.y - from.y) * step) / 20,
      }),
    )
  }
  fireEvent.pointerUp(surface, at(to))
}

const crayon = (colour: string) => screen.getByTestId(`crayon-${colour}`)
const fills = () => Array.from(document.querySelectorAll('[data-testid="paint-fill"]'))
const fillOf = (slug: string) => document.querySelector(`[data-region="${slug}"]`)
const scribbles = () =>
  Array.from(screen.getByTestId('paint-scribbles').querySelectorAll('path'))
const corner = () => screen.queryByTestId('paper-corner')

beforeEach(() => {
  localeStore.reset()
  localeStore.set('ko')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('PaintingBoard — 팔레트 (play-loop §6.3 · §6.4)', () => {
  it('opens with all eight crayons in the tool strip, in one row', () => {
    mountBoard()

    for (const colour of ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown']) {
      expect(screen.getByTestId(`crayon-${colour}`)).toBeInTheDocument()
    }
    expect(screen.getByTestId('play-tool-strip')).toContainElement(crayon('red'))
  })

  it('has the first crayon in hand from the start (§6.6 1행 · D-54)', () => {
    mountBoard()

    expect(crayon('red')).toHaveAttribute('aria-pressed', 'true')
    expect(crayon('blue')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByTestId('crayon-stick-red')).toHaveClass('play-crayon-picked')
  })

  it('names the crayon in hand, this locale first and the other alongside', () => {
    mountBoard()

    expect(screen.getByTestId('paint-colour-name')).toHaveTextContent('빨강 · Red')
  })

  it('picks up the crayon that was tapped, and lifts it out of the tin', () => {
    mountBoard()

    fireEvent.click(crayon('blue'))

    expect(crayon('blue')).toHaveAttribute('aria-pressed', 'true')
    expect(crayon('red')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByTestId('crayon-stick-blue')).toHaveClass('play-crayon-picked')
    expect(screen.getByTestId('crayon-stick-red')).not.toHaveClass('play-crayon-picked')
  })

  it('changes the name in hand the moment a crayon is picked up (§6.4)', () => {
    mountBoard()

    fireEvent.click(crayon('brown'))

    expect(screen.getByTestId('paint-colour-name')).toHaveTextContent('갈색 · Brown')
  })

  it('keeps the last of several taps, with nothing said about the others (§6.6 3행)', () => {
    mountBoard()

    fireEvent.click(crayon('green'))
    fireEvent.click(crayon('pink'))
    fireEvent.click(crayon('yellow'))

    expect(crayon('yellow')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('paint-colour-name')).toHaveTextContent('노랑 · Yellow')
  })

  it('gives every crayon the colour name as its accessible name (§6.4 접근성)', () => {
    mountBoard()

    expect(crayon('purple')).toHaveAccessibleName('보라')
  })
})

describe('PaintingBoard — 채움 (play-loop §6.2 · §6.5)', () => {
  it('fills the area the crayon touched, in the colour in hand', () => {
    const surface = mountBoard()

    expect(fills()).toHaveLength(0)

    touch(surface, middleOf('back'))

    expect(fills()).toHaveLength(1)
    expect(fillOf('back')).toHaveAttribute('fill', crayonVar('red'))
  })

  it('blooms from where the crayon landed rather than from the middle (§6.2 2항)', () => {
    const surface = mountBoard()
    const point = middleOf('belly')

    touch(surface, { x: point.x - 120, y: point.y })

    const fill = fillOf('belly')
    expect(Number(fill?.getAttribute('cx'))).toBeCloseTo(point.x - 120, 0)
    expect(Number(fill?.getAttribute('cy'))).toBeCloseTo(point.y, 0)
    expect(fill).toHaveClass('play-paint-bloom')
  })

  it('fills the neighbour too when the child draws across into it (§6.5 2행)', () => {
    const surface = mountBoard()

    fireEvent.click(crayon('green'))
    drag(surface, middleOf('back'), middleOf('belly'))

    expect(fills()).toHaveLength(2)
    expect(fillOf('back')).toHaveAttribute('fill', crayonVar('green'))
    expect(fillOf('belly')).toHaveAttribute('fill', crayonVar('green'))
  })

  it('paints over an area that was already coloured (§6.5 3행 — 덧칠)', () => {
    const surface = mountBoard()

    touch(surface, middleOf('head'))
    expect(fillOf('head')).toHaveAttribute('fill', crayonVar('red'))

    fireEvent.click(crayon('purple'))
    touch(surface, middleOf('head'))

    expect(fills()).toHaveLength(1)
    expect(fillOf('head')).toHaveAttribute('fill', crayonVar('purple'))
    // 다시 번진다 — 같은 자리에 갈아 끼운 것이 아니라 새로 칠해진 것이다.
    expect(fillOf('head')).toHaveAttribute('data-fill-count', '2')
  })

  it('does nothing, and says nothing, when the same colour lands again (§6.5 4행)', () => {
    const surface = mountBoard()

    touch(surface, middleOf('head'))
    touch(surface, middleOf('head'))
    touch(surface, middleOf('head'))

    expect(fills()).toHaveLength(1)
    expect(fillOf('head')).toHaveAttribute('data-fill-count', '1')
  })

  it('leaves a crayon mark on the bare paper instead of filling anything (§6.5 5행)', () => {
    const surface = mountBoard()

    fireEvent.click(crayon('orange'))
    drag(surface, BARE_PAPER, { x: BARE_PAPER.x + 200, y: BARE_PAPER.y })

    expect(fills()).toHaveLength(0)
    expect(scribbles()).toHaveLength(1)
    expect(scribbles()[0]).toHaveAttribute('stroke', crayonVar('orange'))
    expect(scribbles()[0].getAttribute('d')).toContain('M 80 930')
  })

  it('keeps the marks the child has already made when a new one begins', () => {
    const surface = mountBoard()

    drag(surface, BARE_PAPER, { x: BARE_PAPER.x + 100, y: BARE_PAPER.y })
    drag(surface, { x: BARE_PAPER.x, y: BARE_PAPER.y - 60 }, { x: BARE_PAPER.x + 100, y: BARE_PAPER.y - 60 })

    expect(scribbles()).toHaveLength(2)
  })

  it('stops drawing with touch once a pen has been seen (팜 리젝션 · D-48)', () => {
    const surface = mountBoard()

    fireEvent.pointerDown(surface, { ...at(BARE_PAPER), pointerType: 'pen', pointerId: 1 })
    fireEvent.pointerMove(surface, {
      ...at({ x: BARE_PAPER.x + 100, y: BARE_PAPER.y }),
      pointerType: 'pen',
      pointerId: 1,
    })
    fireEvent.pointerUp(surface, {
      ...at({ x: BARE_PAPER.x + 100, y: BARE_PAPER.y }),
      pointerType: 'pen',
      pointerId: 1,
    })

    fireEvent.pointerDown(surface, {
      ...at({ x: BARE_PAPER.x, y: BARE_PAPER.y - 100 }),
      pointerType: 'touch',
      pointerId: 7,
    })
    fireEvent.pointerMove(surface, {
      ...at({ x: BARE_PAPER.x + 200, y: BARE_PAPER.y - 100 }),
      pointerType: 'touch',
      pointerId: 7,
    })

    expect(scribbles()).toHaveLength(1)
  })

  /*
   * 새 포인터 요구 (오너 실기기 관찰 3).
   *
   * S3의 전체 완성은 아이가 펜을 대고 있는 동안 일어난다. 그 펜이 그대로 S4의 종이로
   * 넘어와 움직이면, 이어지던 손끝이 S4에서는 "빨간 크레용을 쥔 손"이 되어 종이에
   * 점을 남겼다. 이 표면에서 눌린 적이 없는 포인터는 자국을 시작하지 않는다.
   */
  it('does not take a pointer that was already down before this paper arrived', () => {
    const surface = mountBoard()

    // 펜은 이미 눌려 있다 — 이 표면은 그 down을 본 적이 없다.
    fireEvent.pointerMove(surface, at(BARE_PAPER))
    fireEvent.pointerMove(surface, at({ x: BARE_PAPER.x + 60, y: BARE_PAPER.y }))

    expect(scribbles()).toHaveLength(0)
  })

  it('does not fill a region with a pointer that was already down either', () => {
    const surface = mountBoard()

    fireEvent.pointerMove(surface, at(middleOf('back')))

    expect(fills()).toHaveLength(0)
  })

  it('draws again the moment the child presses anew', () => {
    const surface = mountBoard()

    fireEvent.pointerMove(surface, at(BARE_PAPER))
    expect(scribbles()).toHaveLength(0)

    drag(surface, BARE_PAPER, { x: BARE_PAPER.x + 100, y: BARE_PAPER.y })

    expect(scribbles()).toHaveLength(1)
  })

  it('does not fill anything with a palm once the pencil has taken over', () => {
    const surface = mountBoard()

    fireEvent.pointerDown(surface, { ...at(BARE_PAPER), pointerType: 'pen', pointerId: 1 })
    fireEvent.pointerUp(surface, { ...at(BARE_PAPER), pointerType: 'pen', pointerId: 1 })

    fireEvent.pointerDown(surface, {
      ...at(middleOf('back')),
      pointerType: 'touch',
      pointerId: 7,
    })

    expect(fills()).toHaveLength(0)
  })
})

describe('PaintingBoard — 들린 종이 모서리 (play-loop §6.7 · D-55)', () => {
  it('is not there on a fresh sheet (§6.8 `fresh`)', () => {
    mountBoard()

    expect(corner()).not.toBeInTheDocument()
    expect(screen.queryByText('움직여 봐!')).not.toBeInTheDocument()
  })

  it('turns up once the first colour is on the paper (§6.8 `painting`)', () => {
    const surface = mountBoard()

    touch(surface, middleOf('back'))

    expect(corner()).toBeInTheDocument()
    expect(screen.getByText('움직여 봐!')).toBeInTheDocument()
  })

  it('lifts one step further when every area has been coloured once', () => {
    const surface = mountBoard()

    touch(surface, middleOf('back'))
    expect(corner()).not.toHaveClass('play-paper-corner-lifted')

    touch(surface, middleOf('belly'))
    touch(surface, middleOf('head'))

    expect(corner()).toHaveClass('play-paper-corner-lifted')
  })

  it('stands its label beside the flap, in the band the drawing never reaches (§6.7)', () => {
    const surface = mountBoard()

    touch(surface, middleOf('back'))

    /*
     * 4라운드: 종이가 19:10으로 넓어지며 좌우 여백이 21px씩만 남아, 결정 043이 이름을
     * 세워 두었던 종이 밖 자리가 없어졌다. 대신 자산(1400단위 폭)이 절대 닿지 않는 종이
     * 오른쪽 띠가 생겼고 — 이름은 그 안, 플랩 바로 밑이다. 043이 지키려던 것(작품 위에
     * 글자를 얹지 않는다)은 그대로 지켜진다.
     */
    const label = screen.getByText('움직여 봐!')
    expect(screen.getByTestId('play-stage')).toContainElement(label)
    expect(screen.queryByTestId('play-stage-overlay')).not.toBeInTheDocument()
    // 플랩과 한 덩어리다 — 라벨을 톡 쳐도 같은 문이 열린다.
    expect(screen.getByTestId('paper-corner')).toHaveAccessibleName('움직여 봐!')
  })

  it('opens the same one door from the label as from the flap', () => {
    const onComeAlive = vi.fn()
    const surface = mountBoard(onComeAlive)

    touch(surface, middleOf('back'))
    fireEvent.click(screen.getByText('움직여 봐!'))
    fireEvent.click(screen.getByTestId('paper-corner'))

    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  it('hands the painted paper on to S5 — three layers as they stand (§8.3)', () => {
    const onComeAlive = vi.fn()
    const surface = mountBoard(onComeAlive, traced)

    fireEvent.click(crayon('green'))
    touch(surface, middleOf('back'))
    drag(surface, BARE_PAPER, { x: BARE_PAPER.x + 200, y: BARE_PAPER.y })

    const flap = corner()
    if (flap === null) throw new Error('corner missing')
    fireEvent.click(flap)

    expect(onComeAlive).toHaveBeenCalledWith({
      colouring: DINOSAUR_COLOURING,
      traced,
      fills: [{ slug: 'back', colour: 'green' }],
      marks: [{ d: expect.stringContaining('M 80 930'), colour: 'green' }],
    })
  })

  it('takes the drawing to the stage on a single tap, however many follow', () => {
    const onComeAlive = vi.fn()
    const surface = mountBoard(onComeAlive)

    touch(surface, middleOf('back'))
    const flap = corner()
    if (flap === null) throw new Error('corner missing')

    fireEvent.click(flap)
    fireEvent.click(flap)
    fireEvent.click(flap)

    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  it('has no way to S5 at all while the paper has no colour on it', () => {
    const onComeAlive = vi.fn()
    const surface = mountBoard(onComeAlive)

    drag(surface, BARE_PAPER, { x: BARE_PAPER.x + 200, y: BARE_PAPER.y })
    fireEvent.click(screen.getByTestId('paint-surface'))

    expect(corner()).not.toBeInTheDocument()
    expect(onComeAlive).not.toHaveBeenCalled()
  })

  it('has no undo, no rubber, no finishing button and no counting (§6.8)', () => {
    const surface = mountBoard()
    touch(surface, middleOf('back'))

    // 화면의 문구는 쥔 색 이름과 모서리 라벨뿐이다 (§6.1).
    const words = screen.getAllByText(/./).map((node) => node.textContent)
    expect(words.some((word) => word?.includes('다 했'))).toBe(false)
    expect(words.some((word) => word?.match(/\d\s*\/\s*\d/))).toBe(false)
  })
})

describe('PaintingBoard — S3에서 온 종이 (play-loop §2.2 · §8.3)', () => {
  it('shows the guide, the filled-in stretches and the child’s own marks', () => {
    mountBoard(() => undefined, traced)

    expect(screen.getByTestId('tracing-guide-dinosaur')).toBeInTheDocument()
    expect(screen.getByTestId('traced-trail').querySelectorAll('path')).toHaveLength(1)
    expect(
      screen.getByTestId('traced-fill').querySelectorAll('path').length,
    ).toBeGreaterThan(0)
  })

  it('lays the colour under the drawing, so nothing the child drew is buried', () => {
    const surface = mountBoard(() => undefined, traced)
    touch(surface, middleOf('back'))

    const layers = Array.from(screen.getByTestId('play-stage').children)
    const fill = layers.findIndex((layer) => layer.querySelector('[data-testid="paint-fill"]'))
    const trail = layers.findIndex((layer) => layer.matches('[data-testid="traced-layer"]'))

    expect(fill).toBeGreaterThanOrEqual(0)
    expect(fill).toBeLessThan(trail)
  })

  it('stands on its own when there is no drawing to carry over', () => {
    mountBoard()

    expect(screen.queryByTestId('traced-layer')).not.toBeInTheDocument()
    expect(screen.getByTestId('paint-surface')).toBeInTheDocument()
  })
})
