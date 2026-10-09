import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { FillingSurface, type ScratchMark } from '../FillingSurface'
import { BRUSH_MAX_WIDTH, BRUSH_MIN_WIDTH, BRUSH_WIDTH } from '@/lib/fill/brush'
import { PEN_GRACE_MS } from '@/lib/play/handPolicy'
import { crayonVar, type PadColour } from '@/lib/paint/palette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * SF 칠하기 표면 (scratch-loop §5.2 · §5.5).
 *
 * 무대 한 변이 viewBox 한 칸이라 테스트가 좌표를 그대로 쓴다 — jsdom에는 레이아웃이
 * 없으므로 rect만 일러 준다.
 */
function mount(
  props: {
    colour?: PadColour
    cutout?: string | null
    onSweep?: (from: { x: number; y: number }, to: { x: number; y: number }, radius: number) => void
    onMarks?: (marks: readonly ScratchMark[]) => void
  } = {},
) {
  const view = render(
    <FillingSurface
      colour={props.colour ?? 'red'}
      cutout={props.cutout}
      onSweep={props.onSweep}
      onMarks={props.onMarks}
    />,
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

  return { surface, view }
}

const marks = () => Array.from(screen.getByTestId('fill-marks').querySelectorAll('path'))

type PointerInit = {
  pointerId?: number
  pointerType?: string
  buttons?: number
  pressure?: number
}

const at = (x: number, y: number, init: PointerInit = {}) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: x,
  clientY: y,
  ...init,
})

describe('FillingSurface', () => {
  it('leaves the picked colour where the hand went, and keeps it', () => {
    const { surface } = mount({ colour: 'blue' })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(300, 400))
    fireEvent.pointerMove(surface, at(400, 400))
    fireEvent.pointerUp(surface, at(400, 400))

    expect(marks()).toHaveLength(1)
    expect(marks()[0].getAttribute('d')).toBe('M 200 400 L 300 400 L 400 400')
    expect(marks()[0].getAttribute('stroke')).toBe(crayonVar('blue'))
  })

  it('paints a tap too — a touch is a very short sweep (§5.2 조작)', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(900, 500))
    fireEvent.pointerUp(surface, at(900, 500))

    expect(marks()).toHaveLength(1)
    expect(marks()[0].getAttribute('d')).toBe('M 900 500')
  })

  it('keeps every mark in its own colour when the pad changes', () => {
    const { surface, view } = mount({ colour: 'red' })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(300, 400))
    fireEvent.pointerUp(surface, at(300, 400))

    view.rerender(<FillingSurface colour="green" />)

    fireEvent.pointerDown(surface, at(600, 400))
    fireEvent.pointerMove(surface, at(700, 400))

    const drawn = marks().map((path) => path.getAttribute('stroke'))
    expect(drawn).toEqual([crayonVar('red'), crayonVar('green')])
  })

  it('draws at 1.6 W when the pointer says nothing about pressure', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(300, 400))

    expect(marks()[0].getAttribute('stroke-width')).toBe(String(BRUSH_WIDTH))
  })

  it('maps pressure into the narrow band and never outside it', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(200, 400, { pressure: 1 }))
    fireEvent.pointerMove(surface, at(300, 400, { pressure: 1 }))
    fireEvent.pointerUp(surface, at(300, 400, { pressure: 1 }))

    fireEvent.pointerDown(surface, at(600, 400, { pressure: 0.01 }))
    fireEvent.pointerMove(surface, at(700, 400, { pressure: 0.01 }))

    const widths = marks().map((path) => Number(path.getAttribute('stroke-width')))
    expect(widths).toEqual([BRUSH_MAX_WIDTH, BRUSH_MIN_WIDTH])
    for (const width of widths) {
      expect(width).toBeGreaterThanOrEqual(BRUSH_MIN_WIDTH)
      expect(width).toBeLessThanOrEqual(BRUSH_MAX_WIDTH)
    }
  })

  it('carries a sweep on without a break when the pressure changes inside it', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(200, 400, { pressure: 0.1 }))
    fireEvent.pointerMove(surface, at(300, 400, { pressure: 0.1 }))
    fireEvent.pointerMove(surface, at(400, 400, { pressure: 1 }))

    /* 굵기가 바뀌면 path가 갈리되, 새 path는 앞 path가 끝난 자리에서 시작한다. */
    const drawn = marks().map((path) => path.getAttribute('d'))
    expect(drawn).toEqual(['M 200 400 L 300 400', 'M 300 400 L 400 400'])
  })

  it('reports every sweep to the tally with the brush radius', () => {
    const onSweep = vi.fn()
    const { surface } = mount({ onSweep })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(300, 400))

    expect(onSweep).toHaveBeenCalledTimes(2)
    expect(onSweep).toHaveBeenNthCalledWith(1, { x: 200, y: 400 }, { x: 200, y: 400 }, BRUSH_WIDTH / 2)
    expect(onSweep).toHaveBeenNthCalledWith(2, { x: 200, y: 400 }, { x: 300, y: 400 }, BRUSH_WIDTH / 2)
  })

  it('hands the stage to the pencil the moment it appears (결정 041)', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(200, 400, { pointerId: 1, pointerType: 'touch' }))
    fireEvent.pointerMove(surface, at(300, 400, { pointerId: 1, pointerType: 'touch' }))

    fireEvent.pointerDown(surface, at(900, 500, { pointerId: 2, pointerType: 'pen' }))

    // 손날 자국은 그 자리에서 확정되고, 그 뒤 손날의 이동은 종이에 닿지 않는다.
    fireEvent.pointerMove(surface, at(400, 400, { pointerId: 1, pointerType: 'touch' }))

    const drawn = marks().map((path) => path.getAttribute('d'))
    expect(drawn).toEqual(['M 200 400 L 300 400', 'M 900 500'])
  })

  it('ignores a pointer that was already pressed when the paper arrived (결정 051)', () => {
    const { surface } = mount()

    fireEvent.pointerMove(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(300, 400))

    expect(screen.getByTestId('fill-marks').querySelectorAll('path')).toHaveLength(0)

    fireEvent.pointerDown(surface, at(400, 400))
    fireEvent.pointerMove(surface, at(500, 400))

    expect(marks().map((path) => path.getAttribute('d'))).toEqual(['M 400 400 L 500 400'])
  })

  it('breaks the mark at the edge instead of drawing a phantom line across (§5.2 종이 밖)', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(300, 400))
    fireEvent.pointerLeave(surface, at(300, 400))
    fireEvent.pointerMove(surface, at(1500, 900))

    const drawn = marks().map((path) => path.getAttribute('d'))
    expect(drawn).toEqual(['M 200 400 L 300 400', 'M 1500 900'])
  })
})

/**
 * 팜 리젝션 — 잡은 손이 캔버스 밖을 짚은 뒤 펜이 무효 (오너 실기기 관찰).
 *
 * 앞 장부는 그리는 포인터 하나만 받았고, 그 자리는 끝 이벤트가 와야만 비었다. 정책은
 * `handPolicy`가 순수 함수로 들고, 여기서는 표면이 그 정책대로 자국을 남기는지 본다.
 */
describe('FillingSurface — 팜 리젝션 (오너 실기기 관찰)', () => {
  const pen = (id: number) => ({ pointerId: id, pointerType: 'pen' })
  const palm = (id: number) => ({ pointerId: id, pointerType: 'touch' })

  it('keeps painting with the pen while a hand holds the glass outside the paper', () => {
    const { surface } = mount()

    // 잡은 손 — 종이 밖을 짚고 떼지 않는다.
    fireEvent.pointerDown(document.body, at(-40, 300, palm(7)))

    for (const [index, id] of [1, 2, 3].entries()) {
      const y = 200 + index * 200
      fireEvent.pointerDown(surface, at(200, y, pen(id)))
      fireEvent.pointerMove(surface, at(400, y, pen(id)))
      fireEvent.pointerUp(surface, at(400, y, pen(id)))
    }

    expect(marks().map((path) => path.getAttribute('d'))).toEqual([
      'M 200 200 L 400 200',
      'M 200 400 L 400 400',
      'M 200 600 L 400 600',
    ])
  })

  it('starts a new mark on every pen down, even when the last one never heard its lift', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(200, 400, pen(1)))
    fireEvent.pointerMove(surface, at(300, 400, pen(1)))
    // pen 1의 up/cancel이 표면에 오지 않았다.

    fireEvent.pointerDown(surface, at(600, 400, pen(2)))
    fireEvent.pointerMove(surface, at(700, 400, pen(2)))

    expect(marks().map((path) => path.getAttribute('d'))).toEqual([
      'M 200 400 L 300 400',
      'M 600 400 L 700 400',
    ])
  })

  it('leaves nothing for a palm that lands beside the pen — and the pen carries on', () => {
    const onSweep = vi.fn()
    const { surface } = mount({ onSweep })

    fireEvent.pointerDown(surface, at(200, 400, pen(1)))
    fireEvent.pointerDown(surface, at(1200, 800, palm(7)))
    fireEvent.pointerDown(surface, at(1300, 800, palm(8)))
    fireEvent.pointerMove(surface, at(1250, 850, palm(7)))
    fireEvent.pointerMove(surface, at(300, 400, pen(1)))
    fireEvent.pointerUp(surface, at(300, 400, pen(1)))
    fireEvent.pointerMove(surface, at(1350, 850, palm(8)))

    expect(marks().map((path) => path.getAttribute('d'))).toEqual(['M 200 400 L 300 400'])
    // 집계도 손바닥을 보지 않는다.
    expect(onSweep).toHaveBeenCalledTimes(2)
  })

  it('ends only the cancelled mark — the next pen down starts clean', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(200, 400, pen(1)))
    fireEvent.pointerMove(surface, at(300, 400, pen(1)))
    fireEvent.pointerCancel(surface, at(300, 400, pen(1)))
    fireEvent.pointerMove(surface, at(350, 400, pen(1)))

    fireEvent.pointerDown(surface, at(600, 400, pen(2)))
    fireEvent.pointerMove(surface, at(700, 400, pen(2)))

    expect(marks().map((path) => path.getAttribute('d'))).toEqual([
      'M 200 400 L 300 400',
      'M 600 400 L 700 400',
    ])
  })

  it('lets a finger paint again once the pen has been put down for a while', () => {
    vi.useFakeTimers()
    try {
      const { surface } = mount()

      fireEvent.pointerDown(surface, at(200, 400, pen(1)))
      fireEvent.pointerUp(surface, at(200, 400, pen(1)))

      // 펜을 든 직후의 손은 손바닥이다.
      fireEvent.pointerDown(surface, at(500, 400, palm(7)))
      fireEvent.pointerMove(surface, at(600, 400, palm(7)))
      fireEvent.pointerUp(surface, at(600, 400, palm(7)))

      vi.advanceTimersByTime(PEN_GRACE_MS)

      // 펜을 내려놓은 아이의 손가락은 그린다 (무실패).
      fireEvent.pointerDown(surface, at(800, 400, palm(8)))
      fireEvent.pointerMove(surface, at(900, 400, palm(8)))

      expect(marks().map((path) => path.getAttribute('d'))).toEqual([
        'M 200 400',
        'M 800 400 L 900 400',
      ])
    } finally {
      vi.useRealTimers()
    }
  })
})

/**
 * 자국 보고 (§11.1 겹 ① — 아이의 채움).
 *
 * S4의 `PaintingSurface.onMarks`와 같은 자리의 같은 일이다: 종이의 원본은 이 표면이
 * 들고, 그것이 바뀔 때마다 부모가 같은 것을 본다. 그리는 중인 자국도 포함한다 — 손이
 * 아직 닿아 있는 채로 모서리를 톡 친 아이도 그 자국을 가지고 간다.
 */
describe('FillingSurface — 자국 보고', () => {
  it('hands the marks on as they are made, live one included', () => {
    const onMarks = vi.fn<(marks: readonly ScratchMark[]) => void>()
    const { surface } = mount({ colour: 'green', onMarks })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(300, 400))

    expect(onMarks.mock.lastCall?.[0]).toEqual([
      { d: 'M 200 400 L 300 400', colour: 'green', width: BRUSH_WIDTH },
    ])

    fireEvent.pointerUp(surface, at(300, 400))
    fireEvent.pointerDown(surface, at(800, 400))

    expect(onMarks.mock.lastCall?.[0]).toHaveLength(2)
  })
})

/**
 * 오려내기 — 실루엣 안팎이 갈린 두 겹 (§6.3 · §6.5).
 *
 * 자국은 하나도 잘리지 않는다. 같은 자국을 두 번 그리고 위의 것만 실루엣에 clip하면,
 * 안은 아이가 칠한 그대로이고 밖은 아래 겹의 물러난 톤으로 남는다 — 한 획이 경계를
 * 가로지르면 그 자리에서 저절로 갈린다 (§6.5 3행).
 */
describe('FillingSurface — 오려내기 (§6.3)', () => {
  const SQUARE = 'M 100 100 C 100 100 500 100 500 100 C 500 500 500 500 100 500 Z'

  it('keeps one layer while the silhouette is still hidden', () => {
    mount()

    expect(screen.getByTestId('fill-marks')).toBeInTheDocument()
    expect(screen.queryByTestId('fill-marks-outside')).toBeNull()
  })

  it('splits into two layers once the silhouette is cutting the paper', () => {
    const { surface } = mount({ cutout: SQUARE })

    fireEvent.pointerDown(surface, at(200, 200))
    fireEvent.pointerMove(surface, at(900, 200))

    /* 밖은 지워지지 않는다 — 같은 자국이 아래 겹에 그대로 있다 (§6.3 실루엣 밖 색). */
    const outside = screen.getByTestId('fill-marks-outside')
    expect(Array.from(outside.querySelectorAll('path')).map((p) => p.getAttribute('d'))).toEqual([
      'M 200 200 L 900 200',
    ])

    /* 안은 clip 하나로만 갈린다 — 좌표를 자르지 않는다. */
    const inside = screen.getByTestId('fill-marks')
    expect(inside.getAttribute('clip-path')).toMatch(/^url\(#/)
    expect(Array.from(inside.querySelectorAll('path')).map((p) => p.getAttribute('d'))).toEqual([
      'M 200 200 L 900 200',
    ])
  })
})
