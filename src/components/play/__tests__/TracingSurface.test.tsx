import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TracingSurface } from '../TracingSurface'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import { samplePath } from '@/lib/tracing/centreline'

/**
 * The stage is laid out at exactly one viewBox unit per client pixel, so a test
 * can name the coordinates the judgement engine is going to see. jsdom has no
 * layout, so the rect is the one thing that has to be told.
 */
function mount(rect: Partial<DOMRect> = {}) {
  render(<TracingSurface art={DINOSAUR_TRACING} />)
  const surface = screen.getByTestId('tracing-surface')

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
      ...rect,
    }) as DOMRect

  return surface
}

const trails = () =>
  Array.from(screen.getByTestId('tracing-trail').querySelectorAll('path'))

const fills = () => Array.from(screen.getByTestId('tracing-fill').querySelectorAll('path'))

type PointerInit = {
  pointerId?: number
  pointerType?: string
  buttons?: number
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

describe('TracingSurface', () => {
  it('leaves a crayon trail where the pointer went, and keeps it after the lift', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))
    fireEvent.pointerMove(surface, at(400, 900))

    expect(trails()).toHaveLength(1)
    expect(trails()[0].getAttribute('d')).toBe('M 200 900 L 300 900 L 400 900')

    fireEvent.pointerUp(surface, at(400, 900))

    // Nothing is ever taken back (play-loop §5.6, PRD 4.7).
    expect(trails()).toHaveLength(1)
    expect(trails()[0].getAttribute('d')).toBe('M 200 900 L 300 900 L 400 900')
  })

  it('starts a separate trail on the next press instead of joining the two', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))
    fireEvent.pointerUp(surface, at(300, 900))

    fireEvent.pointerDown(surface, at(900, 950))
    fireEvent.pointerMove(surface, at(1000, 950))

    const drawn = trails().map((path) => path.getAttribute('d'))
    expect(drawn).toEqual(['M 200 900 L 300 900', 'M 900 950 L 1000 950'])
  })

  it('fills the guide where the child passed over it, span by span', () => {
    const surface = mount()
    const spine = samplePath(DINOSAUR_TRACING.strokes[0].d)

    expect(fills()).toHaveLength(0)

    fireEvent.pointerDown(surface, at(spine[0].x, spine[0].y))
    for (const point of spine.slice(1, Math.floor(spine.length / 2))) {
      fireEvent.pointerMove(surface, at(point.x, point.y))
    }

    const filled = fills()
    expect(filled.length).toBeGreaterThan(0)
    // Every fill belongs to the stroke that was traced, and none to the others.
    expect(filled.every((path) => path.getAttribute('data-stroke') === '0')).toBe(true)
    expect(filled[0].getAttribute('d')).toBe(DINOSAUR_TRACING.strokes[0].d)
    expect(filled[0]).toHaveAttribute('pathLength', '1')
  })

  it('fills nothing when the child draws well away from every guide', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(120, 60))
    fireEvent.pointerMove(surface, at(400, 60))
    fireEvent.pointerMove(surface, at(700, 60))

    // The mark is kept; it simply is not on a guide (play-loop §5.6).
    expect(trails()).toHaveLength(1)
    expect(fills()).toHaveLength(0)
  })

  it('adds nothing on a second pass over ground already covered', () => {
    const surface = mount()
    const spine = samplePath(DINOSAUR_TRACING.strokes[0].d)
    const run = spine.slice(0, Math.floor(spine.length / 3))

    const trace = () => {
      fireEvent.pointerDown(surface, at(run[0].x, run[0].y))
      for (const point of run.slice(1)) fireEvent.pointerMove(surface, at(point.x, point.y))
      fireEvent.pointerUp(surface, at(run[run.length - 1].x, run[run.length - 1].y))
    }

    trace()
    const after = fills().map((path) => path.getAttribute('stroke-dasharray'))

    trace()
    expect(fills().map((path) => path.getAttribute('stroke-dasharray'))).toEqual(after)
    // The second pass is still a mark of its own — it is kept, not merged away.
    expect(trails()).toHaveLength(2)
  })

  it('stops drawing with touch once a pen has been seen', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 900, { pointerType: 'pen', pointerId: 1 }))
    fireEvent.pointerMove(surface, at(300, 900, { pointerType: 'pen', pointerId: 1 }))
    fireEvent.pointerUp(surface, at(300, 900, { pointerType: 'pen', pointerId: 1 }))

    fireEvent.pointerDown(surface, at(600, 950, { pointerType: 'touch', pointerId: 7 }))
    fireEvent.pointerMove(surface, at(700, 950, { pointerType: 'touch', pointerId: 7 }))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual(['M 200 900 L 300 900'])
  })

  it('draws with a finger when no pen has ever touched the stage', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 900, { pointerType: 'touch', pointerId: 7 }))
    fireEvent.pointerMove(surface, at(300, 900, { pointerType: 'touch', pointerId: 7 }))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual(['M 200 900 L 300 900'])
  })

  it('ignores a second pointer that comes down while one is already drawing', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 900, { pointerId: 1 }))
    fireEvent.pointerDown(surface, at(600, 300, { pointerId: 2 }))
    fireEvent.pointerMove(surface, at(650, 300, { pointerId: 2 }))
    fireEvent.pointerMove(surface, at(300, 900, { pointerId: 1 }))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual(['M 200 900 L 300 900'])
  })

  it('breaks the trail at the edge of the stage rather than bridging it', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))
    fireEvent.pointerLeave(surface, at(300, 900))

    fireEvent.pointerDown(surface, at(1100, 900))
    fireEvent.pointerMove(surface, at(1200, 900))

    const drawn = trails().map((path) => path.getAttribute('d'))
    expect(drawn).toEqual(['M 200 900 L 300 900', 'M 1100 900 L 1200 900'])
    // No single path carries both marks — that would be the phantom straight
    // line across the stage that §5.6 forbids.
    expect(drawn.some((d) => d?.includes('300 900 L 1100'))).toBe(false)
  })

  it('hands the stage over when the pen arrives on top of a resting palm', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 950, { pointerType: 'touch', pointerId: 7 }))
    fireEvent.pointerMove(surface, at(300, 950, { pointerType: 'touch', pointerId: 7 }))

    fireEvent.pointerDown(surface, at(900, 900, { pointerType: 'pen', pointerId: 1 }))
    fireEvent.pointerMove(surface, at(1000, 900, { pointerType: 'pen', pointerId: 1 }))
    // The palm keeps dragging and no longer leaves anything behind.
    fireEvent.pointerMove(surface, at(400, 950, { pointerType: 'touch', pointerId: 7 }))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual([
      'M 200 950 L 300 950',
      'M 900 900 L 1000 900',
    ])
  })

  it('takes a coordinate it cannot work out as no coordinate at all', () => {
    const surface = mount({ left: Number.NaN, top: Number.NaN })

    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))
    fireEvent.pointerUp(surface, at(300, 900))

    expect(trails()).toHaveLength(0)
    expect(fills()).toHaveLength(0)
  })

  it('draws nothing when the stage has no measurable size yet', () => {
    render(<TracingSurface art={DINOSAUR_TRACING} />)
    const surface = screen.getByTestId('tracing-surface')

    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))

    expect(trails()).toHaveLength(0)
  })
})
