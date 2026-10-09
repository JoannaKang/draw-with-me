import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PICTURE_HANDOVER_MS, TracingSurface } from '../TracingSurface'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import { samplePath } from '@/lib/tracing/centreline'

/**
 * The stage is laid out at exactly one viewBox unit per client pixel, so a test
 * can name the coordinates the judgement engine is going to see. jsdom has no
 * layout, so the rect is the one thing that has to be told.
 */
function mount(
  rect: Partial<DOMRect> = {},
  hooks: {
    onDrawStart?: () => void
    onPictureComplete?: () => void
  } = {},
) {
  render(<TracingSurface art={DINOSAUR_TRACING} {...hooks} />)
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

  it('lets a new pen down start its own trail even while another is drawing (펜은 언제나 이긴다)', () => {
    const surface = mount()

    // 펜은 하나뿐이다 — 둘째 펜 down은 앞 펜의 끝을 못 들었다는 뜻이다 (오너 실기기 관찰).
    fireEvent.pointerDown(surface, at(200, 900, { pointerId: 1 }))
    fireEvent.pointerDown(surface, at(600, 300, { pointerId: 2 }))
    fireEvent.pointerMove(surface, at(650, 300, { pointerId: 2 }))
    fireEvent.pointerMove(surface, at(300, 900, { pointerId: 1 }))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual(['M 200 900', 'M 600 300 L 650 300'])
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

  /*
   * 새 포인터 요구 (오너 실기기 관찰 3).
   *
   * 종이가 놓이는 순간 이미 유리에 눌려 있던 손·펜은 이 종이의 것이 아니다. 자국은
   * 새 pointerdown에서만 시작한다 — 그래야 앞 장면에서 이어진 손끝이 다음 종이의
   * 첫 자국이 되지 않는다.
   */
  it('does not take a pointer that was already down when the paper arrived', () => {
    const surface = mount()

    fireEvent.pointerMove(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))

    expect(trails()).toHaveLength(0)

    // 다시 대면 그때부터가 이 종이의 첫 자국이다.
    fireEvent.pointerDown(surface, at(400, 900))
    fireEvent.pointerMove(surface, at(500, 900))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual(['M 400 900 L 500 900'])
  })

  it('still picks the hand back up when it comes in from off the stage (§5.6)', () => {
    const surface = mount()

    // 무대 위에서 시작해 가장자리로 나갔다 — 손은 떼지 않았다.
    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))
    fireEvent.pointerLeave(surface, at(300, 900))

    // 같은 손이 그대로 무대로 돌아온다. 새 자국으로 이어지되 다리는 놓이지 않는다.
    fireEvent.pointerMove(surface, at(1100, 900))
    fireEvent.pointerMove(surface, at(1200, 900))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual([
      'M 200 900 L 300 900',
      'M 1100 900 L 1200 900',
    ])
  })

  it('lets go of a cancelled pointer for good — 이어지던 손은 다시 눌러야 한다', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))
    fireEvent.pointerCancel(surface, at(300, 900))

    // 취소된 자리에서 확정된다 (무손실), 그리고 그 포인터는 더 그리지 않는다.
    fireEvent.pointerMove(surface, at(400, 900))

    expect(trails().map((path) => path.getAttribute('d'))).toEqual(['M 200 900 L 300 900'])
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

/** 획 하나를 처음부터 끝까지 — 커버율이 80%를 넘겨 완성에 닿는다 (결정 050). */
function traceStroke(surface: HTMLElement, index: number) {
  const spine = samplePath(DINOSAUR_TRACING.strokes[index].d)

  fireEvent.pointerDown(surface, at(spine[0].x, spine[0].y))
  for (const point of spine.slice(1)) fireEvent.pointerMove(surface, at(point.x, point.y))

  const last = spine[spine.length - 1]
  fireEvent.pointerUp(surface, at(last.x, last.y))
}

/** 획 하나를 4분의 1만 — 전체 완성이 모든 획에 요구하는 흔적만큼 (결정 050). */
function touchStroke(surface: HTMLElement, index: number) {
  const spine = samplePath(DINOSAUR_TRACING.strokes[index].d)
  const run = spine.slice(0, Math.ceil(spine.length / 4))

  fireEvent.pointerDown(surface, at(run[0].x, run[0].y))
  for (const point of run.slice(1)) fireEvent.pointerMove(surface, at(point.x, point.y))

  const last = run[run.length - 1]
  fireEvent.pointerUp(surface, at(last.x, last.y))
}

/** 그림이 온전해지는 최소 — 등과 배를 긋고 다리 둘을 지나간다 (§5.8 · 결정 050). */
function traceWholePicture(surface: HTMLElement) {
  traceStroke(surface, 0)
  traceStroke(surface, 1)
  touchStroke(surface, 2)
  touchStroke(surface, 3)
}

const joins = () =>
  Array.from(screen.getByTestId('tracing-fill').querySelectorAll('path[data-join]'))

describe('TracingSurface — 완성 연출 (play-loop §5.3 ② · §5.8)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('says the drawing has begun once, however many marks follow', () => {
    const onDrawStart = vi.fn()
    const surface = mount({}, { onDrawStart })

    expect(onDrawStart).not.toHaveBeenCalled()

    fireEvent.pointerDown(surface, at(200, 900))
    fireEvent.pointerMove(surface, at(300, 900))
    fireEvent.pointerUp(surface, at(300, 900))

    fireEvent.pointerDown(surface, at(600, 950))
    fireEvent.pointerMove(surface, at(700, 950))

    expect(onDrawStart).toHaveBeenCalledTimes(1)
  })

  it('joins up the rest of a stroke the moment that stroke is finished', () => {
    const surface = mount()
    const spine = samplePath(DINOSAUR_TRACING.strokes[0].d)

    // A third of the way along: the stroke is being filled, nothing is joined up.
    fireEvent.pointerDown(surface, at(spine[0].x, spine[0].y))
    for (const point of spine.slice(1, Math.floor(spine.length / 3))) {
      fireEvent.pointerMove(surface, at(point.x, point.y))
    }
    expect(fills().length).toBeGreaterThan(0)
    expect(joins()).toHaveLength(0)

    for (const point of spine.slice(Math.floor(spine.length / 3))) {
      fireEvent.pointerMove(surface, at(point.x, point.y))
    }
    fireEvent.pointerUp(surface, at(spine[spine.length - 1].x, spine[spine.length - 1].y))

    // Only the finished stroke is joined up, and it is drawn along, not swapped:
    // the crayon path carries the join animation rather than a new geometry.
    const joined = joins()
    expect(joined.length).toBeGreaterThan(0)
    expect(joined.every((path) => path.getAttribute('data-stroke') === '0')).toBe(true)
    expect(joined.every((path) => path.getAttribute('d') === DINOSAUR_TRACING.strokes[0].d)).toBe(
      true,
    )
    expect(joined[0]).toHaveClass('play-crayon-join')
  })

  it('leaves the strokes the child never touched alone until the picture is whole', () => {
    const surface = mount()

    traceStroke(surface, 2)

    expect(joins().every((path) => path.getAttribute('data-stroke') === '2')).toBe(true)
  })

  it('hands over 0.8s after the picture is whole, once (§5.8)', () => {
    const onPictureComplete = vi.fn()
    const surface = mount({}, { onPictureComplete })

    traceStroke(surface, 0)
    expect(onPictureComplete).not.toHaveBeenCalled()

    // 등과 배로 길이 가중 77%. 다리에 손을 대기 전까지는 그림이 온전해지지 않는다
    // (결정 050) — 옛 규칙에서 여기가 다리가 저절로 그려지던 자리다.
    traceStroke(surface, 1)
    expect(onPictureComplete).not.toHaveBeenCalled()

    touchStroke(surface, 2)
    touchStroke(surface, 3)
    // The joining-up and the sparkles come first; the screen does not change yet.
    expect(onPictureComplete).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(PICTURE_HANDOVER_MS - 1)
    })
    expect(onPictureComplete).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(onPictureComplete).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(PICTURE_HANDOVER_MS * 4)
    })
    expect(onPictureComplete).toHaveBeenCalledTimes(1)
  })

  it('joins up every remaining stroke when the picture is whole', () => {
    const surface = mount()

    traceWholePicture(surface)

    const strokes = new Set(joins().map((path) => path.getAttribute('data-stroke')))
    expect(strokes).toEqual(new Set(['0', '1', '2', '3']))
  })

  it('keeps taking the child’s hand all through the finale (결정 012)', () => {
    const surface = mount({}, { onPictureComplete: () => undefined })

    traceWholePicture(surface)
    const before = trails().length

    fireEvent.pointerDown(surface, at(120, 60))
    fireEvent.pointerMove(surface, at(400, 60))

    expect(trails()).toHaveLength(before + 1)
    expect(trails()[before].getAttribute('d')).toBe('M 120 60 L 400 60')
  })
})
