import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { HOLD_MS, HoldButton } from '../HoldButton'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function renderHoldButton(onComplete: () => void) {
  const view = render(
    <HoldButton onComplete={onComplete} hint="길게 눌러 시작">
      시작!
    </HoldButton>,
  )
  return { ...view, button: screen.getByRole('button', { name: '시작!' }) }
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

describe('HoldButton', () => {
  it('completes once when the hold runs its full length', () => {
    const onComplete = vi.fn()
    const { button } = renderHoldButton(onComplete)

    fireEvent.pointerDown(button)
    advance(HOLD_MS)

    expect(onComplete).toHaveBeenCalledTimes(1)

    advance(5 * HOLD_MS)
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('shows the hint from the start, not after a missed hold', () => {
    const onComplete = vi.fn()
    renderHoldButton(onComplete)

    expect(screen.getByText('길게 눌러 시작')).toBeInTheDocument()
  })

  it('rewinds in silence when the finger leaves early', () => {
    const onComplete = vi.fn()
    const { button, container } = renderHoldButton(onComplete)
    const before = container.textContent

    fireEvent.pointerDown(button)
    advance(500)
    fireEvent.pointerUp(button)
    advance(5 * HOLD_MS)

    expect(onComplete).not.toHaveBeenCalled()
    // flows §3: no "press and hold" nagging appears after the miss.
    expect(container.textContent).toBe(before)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('cancels when the pointer slides off the target', () => {
    const onComplete = vi.fn()
    const { button } = renderHoldButton(onComplete)

    fireEvent.pointerDown(button)
    advance(500)
    fireEvent.pointerLeave(button)
    advance(5 * HOLD_MS)

    expect(onComplete).not.toHaveBeenCalled()
  })

  it('cancels when the browser takes the pointer away', () => {
    const onComplete = vi.fn()
    const { button } = renderHoldButton(onComplete)

    fireEvent.pointerDown(button)
    advance(500)
    fireEvent.pointerCancel(button)
    advance(5 * HOLD_MS)

    expect(onComplete).not.toHaveBeenCalled()
  })

  it('winds the progress indicator forward while held and back on release', () => {
    const onComplete = vi.fn()
    const { button } = renderHoldButton(onComplete)
    const progress = button.querySelector('[data-hold-progress]')

    expect(progress).toHaveAttribute('data-holding', 'false')

    fireEvent.pointerDown(button)
    expect(progress).toHaveAttribute('data-holding', 'true')

    advance(500)
    fireEvent.pointerUp(button)
    expect(progress).toHaveAttribute('data-holding', 'false')
  })

  it('does not fire after unmounting mid-hold', () => {
    const onComplete = vi.fn()
    const { button, unmount } = renderHoldButton(onComplete)

    fireEvent.pointerDown(button)
    advance(500)
    unmount()
    advance(5 * HOLD_MS)

    expect(onComplete).not.toHaveBeenCalled()
  })
})
