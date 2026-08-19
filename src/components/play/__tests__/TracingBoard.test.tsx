import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TracingBoard } from '../TracingBoard'
import { PICTURE_HANDOVER_MS } from '../TracingSurface'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'
import { samplePath } from '@/lib/tracing/centreline'

/** 무대 한 변이 viewBox 한 칸 — 테스트가 판정이 볼 좌표를 그대로 쓴다. */
function mountBoard(onToPaint: (reason: 'complete' | 'door') => void = () => undefined) {
  render(
    <LocaleProvider>
      <TracingBoard art={DINOSAUR_TRACING} onToPaint={onToPaint} />
    </LocaleProvider>,
  )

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
    }) as DOMRect

  return surface
}

const at = (x: number, y: number) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: x,
  clientY: y,
})

/** 빈 종이에 한 획 — 가이드와 상관없는 자국이라도 그리기는 시작된 것이다. */
function scribble(surface: HTMLElement) {
  fireEvent.pointerDown(surface, at(200, 900))
  fireEvent.pointerMove(surface, at(300, 900))
  fireEvent.pointerUp(surface, at(300, 900))
}

function traceStroke(surface: HTMLElement, index: number) {
  const spine = samplePath(DINOSAUR_TRACING.strokes[index].d)

  fireEvent.pointerDown(surface, at(spine[0].x, spine[0].y))
  for (const point of spine.slice(1)) fireEvent.pointerMove(surface, at(point.x, point.y))

  const last = spine[spine.length - 1]
  fireEvent.pointerUp(surface, at(last.x, last.y))
}

const crayonTin = () => screen.getByTestId('crayon-tin')

beforeEach(() => {
  vi.useFakeTimers()
  localeStore.reset()
  localeStore.set('ko')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('TracingBoard — S3', () => {
  it('opens with the guide, the arrow and the closed crayon tin', () => {
    mountBoard()

    expect(screen.getByTestId('tracing-guide-dinosaur')).toBeInTheDocument()
    expect(screen.getByTestId('start-arrow')).toBeInTheDocument()
    expect(screen.getByText('여기부터!')).toBeInTheDocument()
    // 도구 띠 오른쪽 끝 — 아이가 그리는 동안 손이 가는 자리에서 가장 먼 곳 (§5.7).
    expect(screen.getByTestId('play-tool-strip')).toContainElement(crayonTin())
  })

  it('names the tin with the word for what the child is about to do', () => {
    mountBoard()

    expect(screen.getByText('색칠하기')).toBeInTheDocument()
  })

  it('takes the arrow away the moment the child starts drawing', () => {
    const surface = mountBoard()

    scribble(surface)

    expect(screen.queryByTestId('start-arrow')).not.toBeInTheDocument()
    expect(screen.queryByText('여기부터!')).not.toBeInTheDocument()
  })

  it('never brings the arrow back to hurry the child along (결정 024 / D-31)', () => {
    const surface = mountBoard()

    scribble(surface)
    act(() => {
      vi.advanceTimersByTime(5 * 60 * 1000)
    })

    expect(screen.queryByTestId('start-arrow')).not.toBeInTheDocument()
  })

  it('opens the way to colouring on a single tap of the tin, and only once', () => {
    const onToPaint = vi.fn()
    mountBoard(onToPaint)

    fireEvent.click(crayonTin())
    fireEvent.click(crayonTin())
    fireEvent.click(crayonTin())

    expect(onToPaint).toHaveBeenCalledTimes(1)
    expect(onToPaint).toHaveBeenCalledWith('door')
  })

  it('goes on its own when the picture is whole (§5.8)', () => {
    const onToPaint = vi.fn()
    const surface = mountBoard(onToPaint)

    traceStroke(surface, 0)
    traceStroke(surface, 1)
    expect(onToPaint).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(PICTURE_HANDOVER_MS)
    })

    expect(onToPaint).toHaveBeenCalledTimes(1)
    expect(onToPaint).toHaveBeenCalledWith('complete')
  })

  it('leaves by one door only — a tin tapped after the finale changes nothing', () => {
    const onToPaint = vi.fn()
    const surface = mountBoard(onToPaint)

    traceStroke(surface, 0)
    traceStroke(surface, 1)
    act(() => {
      vi.advanceTimersByTime(PICTURE_HANDOVER_MS)
    })

    fireEvent.click(crayonTin())

    expect(onToPaint).toHaveBeenCalledTimes(1)
    expect(onToPaint).toHaveBeenCalledWith('complete')
  })

  it('lets the tin win when it is tapped first, finale or not', () => {
    const onToPaint = vi.fn()
    const surface = mountBoard(onToPaint)

    traceStroke(surface, 0)
    traceStroke(surface, 1)
    fireEvent.click(crayonTin())

    act(() => {
      vi.advanceTimersByTime(PICTURE_HANDOVER_MS)
    })

    expect(onToPaint).toHaveBeenCalledTimes(1)
    expect(onToPaint).toHaveBeenCalledWith('door')
  })
})
