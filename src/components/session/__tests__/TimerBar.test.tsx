import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TimerBar } from '../TimerBar'
import { HOLD_MS } from '@/components/HoldButton'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { phaseOf } from '@/lib/session/sessionClock'
import { sessionStore } from '@/lib/session/sessionStore'

const SECOND = 1_000
const MINUTE = 60 * SECOND
const T0 = 1_700_000_000_000

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(T0)
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
  sessionStore.reset()
})

afterEach(() => {
  vi.useRealTimers()
})

/** Starts a session of `minutes` and renders the bar at its first moment. */
function renderRunning(minutes = 15) {
  sessionStore.setDuration(minutes)
  sessionStore.startSession(T0)

  return render(
    <LocaleProvider>
      <TimerBar />
    </LocaleProvider>,
  )
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

function crayon() {
  return screen.getByTestId('timer-crayon')
}

const PAUSE_LABEL = '길게 눌러 잠깐 멈추기'
const RESUME_LABEL = '길게 눌러 다시 놀기'

/** Runs a hold on the handle all the way through, the way a guardian would. */
function holdHandle(name: string) {
  fireEvent.pointerDown(screen.getByRole('button', { name }))
  advance(HOLD_MS)
}

function phase() {
  return phaseOf(sessionStore.getSnapshot(), Date.now())
}

describe('TimerBar crayon', () => {
  it('starts at full length and shortens with the time left', () => {
    renderRunning(10)
    expect(parseFloat(crayon().style.width)).toBeCloseTo(100, 2)

    advance(5 * MINUTE)
    expect(parseFloat(crayon().style.width)).toBeCloseTo(50, 2)

    advance(4 * MINUTE)
    expect(parseFloat(crayon().style.width)).toBeCloseTo(10, 2)
  })

  it('crosses from olive to red over the last fifth, not at a boundary', () => {
    // Decision 033: warmth drives a color-mix, so the transition is continuous.
    renderRunning(10)
    const warmth = () => parseFloat(crayon().style.getPropertyValue('--crayon-warmth'))

    expect(warmth()).toBeCloseTo(0, 5)

    advance(7 * MINUTE) // 30% left — still cold
    expect(warmth()).toBeCloseTo(0, 5)

    advance(1 * MINUTE) // 20% left — the crossing begins at zero
    expect(warmth()).toBeCloseTo(0, 5)

    advance(1 * MINUTE) // 10% left — halfway across
    expect(warmth()).toBeCloseTo(0.5, 2)

    advance(1 * MINUTE) // spent
    expect(warmth()).toBeCloseTo(1, 5)
  })
})

describe('TimerBar guardian figure', () => {
  it('shows the minutes left beside its label, and no other number', () => {
    renderRunning(15)

    expect(screen.getByText('남은 시간')).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
    expect(screen.getByText('분')).toBeInTheDocument()
  })

  it('rounds the minutes up so a part-minute still counts', () => {
    renderRunning(15)

    advance(30 * SECOND)
    expect(screen.getByText('15')).toBeInTheDocument()

    advance(30 * SECOND)
    expect(screen.getByText('14')).toBeInTheDocument()

    advance(6 * MINUTE + 30 * SECOND)
    expect(screen.getByText('8')).toBeInTheDocument()
  })
})

describe('TimerBar closing notice', () => {
  it('stays quiet until the last minute', () => {
    renderRunning(5)

    expect(screen.queryByText('조금만 더 놀 수 있어요')).toBeNull()

    advance(4 * MINUTE)
    expect(screen.getByText('조금만 더 놀 수 있어요')).toBeInTheDocument()
  })

  it('counts three, two, one through the last ten seconds', () => {
    renderRunning(5)
    advance(4 * MINUTE + 50 * SECOND)

    expect(screen.getByText('셋')).toBeInTheDocument()
    expect(screen.queryByText('둘')).toBeNull()

    advance(4 * SECOND)
    expect(screen.getByText('둘')).toBeInTheDocument()
    expect(screen.queryByText('셋')).toBeNull()

    advance(3 * SECOND)
    expect(screen.getByText('하나')).toBeInTheDocument()
    expect(screen.queryByText('둘')).toBeNull()
  })

  it('falls silent once the session is spent — the goodbye is S6’s', () => {
    renderRunning(5)

    advance(5 * MINUTE)

    expect(screen.queryByText('하나')).toBeNull()
    expect(screen.queryByText('조금만 더 놀 수 있어요')).toBeNull()
  })

  it('never raises an alert — the closing count is spoken politely', () => {
    const { container } = renderRunning(5)

    advance(4 * MINUTE + 55 * SECOND)

    expect(container.querySelector('[role="alert"]')).toBeNull()
  })
})

describe('TimerBar pause handle', () => {
  it('carries its standing label from the first frame', () => {
    renderRunning(15)

    // flows §3: the instruction is beside the target from the start, so it can
    // never read as feedback about a hold that was missed.
    expect(screen.getByRole('button', { name: PAUSE_LABEL })).toBeInTheDocument()
    expect(screen.getByText(PAUSE_LABEL)).toBeInTheDocument()
  })

  it('stops the clock on a full hold, then offers to pick it back up', () => {
    renderRunning(15)

    holdHandle(PAUSE_LABEL)

    expect(phase()).toBe('paused')
    expect(screen.getByRole('button', { name: RESUME_LABEL })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: PAUSE_LABEL })).toBeNull()
  })

  it('gives back every second the session stood still', () => {
    renderRunning(15)
    advance(1 * MINUTE)

    holdHandle(PAUSE_LABEL)
    advance(3 * MINUTE)
    expect(screen.getByText('14')).toBeInTheDocument()

    holdHandle(RESUME_LABEL)

    expect(phase()).toBe('running')
    expect(sessionStore.getSnapshot().pausedTotalMs).toBe(3 * MINUTE + HOLD_MS)
    // The minute that had gone is still gone; the pause cost nothing.
    expect(screen.getByText('14')).toBeInTheDocument()
  })

  it('leaves the crayon exactly where it stopped', () => {
    renderRunning(10)
    advance(5 * MINUTE)

    holdHandle(PAUSE_LABEL)
    const stopped = crayon().style.width

    advance(3 * MINUTE)

    expect(crayon().style.width).toBe(stopped)
  })

  it('lets the closing line stand down while paused, and back up on resume', () => {
    renderRunning(5)
    advance(4 * MINUTE + 10 * SECOND)
    expect(screen.getByText('조금만 더 놀 수 있어요')).toBeInTheDocument()

    holdHandle(PAUSE_LABEL)
    // Derived from the phase, not replayed: a paused session says nothing about
    // the last minute, and saying it again on resume is the same state, not a
    // second signal (flows §5.3).
    expect(screen.queryByText('조금만 더 놀 수 있어요')).toBeNull()

    holdHandle(RESUME_LABEL)

    expect(screen.getByText('조금만 더 놀 수 있어요')).toBeInTheDocument()
  })

  it('is gone once the session is spent — there is nothing left to stop', () => {
    renderRunning(5)

    advance(5 * MINUTE)

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByText(PAUSE_LABEL)).toBeNull()
  })
})
