import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { FillingSurface } from '../FillingSurface'
import { BRUSH_MAX_WIDTH, BRUSH_MIN_WIDTH, BRUSH_WIDTH } from '@/lib/fill/brush'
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
    onSweep?: (from: { x: number; y: number }, to: { x: number; y: number }, radius: number) => void
  } = {},
) {
  const view = render(<FillingSurface colour={props.colour ?? 'red'} onSweep={props.onSweep} />)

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
