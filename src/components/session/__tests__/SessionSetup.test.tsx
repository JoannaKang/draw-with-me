import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SessionSetup } from '../SessionSetup'
import { HOLD_MS } from '@/components/HoldButton'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { MS_PER_MINUTE } from '@/lib/session/durations'
import { phaseOf } from '@/lib/session/sessionClock'
import { sessionStore } from '@/lib/session/sessionStore'

const T0 = 1_700_000_000_000

function renderSetup() {
  return render(
    <LocaleProvider>
      <SessionSetup />
    </LocaleProvider>,
  )
}

function minutes() {
  return sessionStore.getSnapshot().durationMs / MS_PER_MINUTE
}

/** Anchored so that "5분" does not also match the "15분 기본" cell. */
function preset(label: string) {
  return screen.getByRole('button', { name: new RegExp(`^${label}`) })
}

beforeEach(() => {
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
  sessionStore.reset()
  drawingsStore.beginSession()
})

describe('SessionSetup presets', () => {
  it('asks the guardian one question and marks 15 minutes as the default', () => {
    renderSetup()

    expect(screen.getByText('얼마나 놀까요?')).toBeInTheDocument()
    expect(screen.getByText('이 화면은 어른이 정해요')).toBeInTheDocument()
    expect(preset('15분')).toHaveTextContent('기본')
    expect(preset('15분')).toHaveAttribute('aria-pressed', 'true')
    expect(preset('5분')).toHaveAttribute('aria-pressed', 'false')
  })

  it('offers all five lengths on one row', () => {
    renderSetup()

    for (const label of ['5분', '10분', '15분', '20분', '30분']) {
      expect(preset(label)).toBeInTheDocument()
    }
  })

  it('changes the agreed length on a single tap', async () => {
    const user = userEvent.setup()
    renderSetup()

    await user.click(preset('30분'))

    expect(minutes()).toBe(30)
    expect(preset('30분')).toHaveAttribute('aria-pressed', 'true')
    expect(preset('15분')).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('SessionSetup custom stepper', () => {
  it('stays folded until the guardian opens it', async () => {
    const user = userEvent.setup()
    renderSetup()

    expect(screen.queryByRole('button', { name: '늘리기' })).toBeNull()

    await user.click(screen.getByRole('button', { name: '직접 정하기' }))

    expect(screen.getByRole('button', { name: '늘리기' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '줄이기' })).toBeInTheDocument()
  })

  it('steps the length in five-minute notches', async () => {
    const user = userEvent.setup()
    renderSetup()
    await user.click(screen.getByRole('button', { name: '직접 정하기' }))

    await user.click(screen.getByRole('button', { name: '늘리기' }))
    expect(minutes()).toBe(20)

    await user.click(screen.getByRole('button', { name: '줄이기' }))
    await user.click(screen.getByRole('button', { name: '줄이기' }))
    expect(minutes()).toBe(10)
  })

  it('drops the preset selection while the custom value is in play', async () => {
    const user = userEvent.setup()
    renderSetup()

    await user.click(screen.getByRole('button', { name: '직접 정하기' }))

    expect(preset('15분')).toHaveAttribute('aria-pressed', 'false')
  })

  it('folds the stepper again when a preset is tapped', async () => {
    const user = userEvent.setup()
    renderSetup()
    await user.click(screen.getByRole('button', { name: '직접 정하기' }))

    await user.click(preset('10분'))

    expect(screen.queryByRole('button', { name: '늘리기' })).toBeNull()
    expect(preset('10분')).toHaveAttribute('aria-pressed', 'true')
    expect(minutes()).toBe(10)
  })

  it('goes quiet at the upper bound instead of warning', async () => {
    const user = userEvent.setup()
    const { container } = renderSetup()
    await user.click(screen.getByRole('button', { name: '직접 정하기' }))

    const more = screen.getByRole('button', { name: '늘리기' })
    for (let i = 0; i < 12; i += 1) await user.click(more)
    expect(minutes()).toBe(60)

    const atCeiling = container.textContent
    await user.click(more)

    expect(minutes()).toBe(60)
    expect(container.textContent).toBe(atCeiling)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
    expect(container.querySelector('button[disabled]')).toBeNull()
  })

  it('goes quiet at the lower bound too', async () => {
    const user = userEvent.setup()
    renderSetup()
    await user.click(screen.getByRole('button', { name: '직접 정하기' }))

    const less = screen.getByRole('button', { name: '줄이기' })
    for (let i = 0; i < 5; i += 1) await user.click(less)

    expect(minutes()).toBe(5)
  })
})

describe('SessionSetup start hold', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the standing hold instruction from the first frame', () => {
    renderSetup()

    expect(screen.getByText('길게 눌러 시작')).toBeInTheDocument()
  })

  it('leaves the session in preview when the press is short', () => {
    const { container } = renderSetup()
    const start = screen.getByRole('button', { name: '시작!' })
    const before = container.textContent

    fireEvent.pointerDown(start)
    act(() => {
      vi.advanceTimersByTime(400)
    })
    fireEvent.pointerUp(start)
    act(() => {
      vi.advanceTimersByTime(2_000)
    })

    expect(phaseOf(sessionStore.getSnapshot(), T0)).toBe('preview')
    expect(container.textContent).toBe(before)
  })

  it('runs the agreed length once the hold completes', () => {
    renderSetup()
    const start = screen.getByRole('button', { name: '시작!' })

    fireEvent.pointerDown(start)
    act(() => {
      vi.advanceTimersByTime(HOLD_MS)
    })

    const state = sessionStore.getSnapshot()
    expect(state.startedAt).not.toBeNull()
    expect(phaseOf(state, state.startedAt ?? 0)).toBe('running')
  })

  it('opens an empty drawer for the new session (play-loop §8.4)', () => {
    // 지난 세션의 종이들 — 오늘의 요약이 어제 것을 세지 않는다.
    drawingsStore.open('cat', 'plain', 'walk')
    renderSetup()

    fireEvent.pointerDown(screen.getByRole('button', { name: '시작!' }))
    act(() => {
      vi.advanceTimersByTime(HOLD_MS)
    })

    expect(drawingsStore.getSnapshot()).toEqual([])
  })
})
