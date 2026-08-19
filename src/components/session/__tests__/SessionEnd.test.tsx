import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FAREWELL_MS, SessionEnd } from '../SessionEnd'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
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

/** A pause of `forMs`, taken `afterMs` of active play. */
type Pause = { afterMs: number; forMs: number }

/**
 * Plays a whole session through the store, so the summary reads the same facts
 * a real run would leave behind rather than a hand-built object.
 */
function playSession({
  minutes = 15,
  pauses = [] as Pause[],
} = {}) {
  sessionStore.setDuration(minutes)
  sessionStore.startSession(T0)

  let wall = T0
  let active = 0
  for (const pause of pauses) {
    wall += pause.afterMs - active
    active = pause.afterMs
    sessionStore.pauseSession(wall)
    wall += pause.forMs
    sessionStore.resumeSession(wall)
  }

  return render(
    <LocaleProvider>
      <SessionEnd />
    </LocaleProvider>,
  )
}

function passTheFarewell() {
  act(() => {
    vi.advanceTimersByTime(FAREWELL_MS)
  })
}

describe('SessionEnd — the child’s half', () => {
  it('says goodbye first, with nothing to press', () => {
    playSession()

    expect(screen.getByText('오늘은 여기까지!')).toBeInTheDocument()
    expect(screen.getByText('그린 그림은 잘 넣어 뒀어요')).toBeInTheDocument()
    // flows §7.1: three seconds that belong to the child — no skip, no control.
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByText('오늘의 그리기')).toBeNull()
  })

  it('brings the title home inside the oval frame', () => {
    playSession()

    expect(screen.getByLabelText('그려봐')).toBeInTheDocument()
    expect(screen.getByTestId('oval-frame')).toBeInTheDocument()
  })

  it('hands over to the summary on its own after three seconds', () => {
    playSession()

    passTheFarewell()

    expect(screen.queryByText('오늘은 여기까지!')).toBeNull()
    expect(screen.getByText('오늘의 그리기')).toBeInTheDocument()
  })
})

describe('SessionEnd — the guardian’s summary', () => {
  it('reports the time together as a number beside its unit', () => {
    playSession({ minutes: 20 })
    passTheFarewell()

    const row = within(screen.getByTestId('summary-duration'))
    expect(row.getByText('함께한 시간')).toBeInTheDocument()
    // Decision 015: the value is never interpolated into a sentence.
    expect(row.getByText('20')).toBeInTheDocument()
    expect(row.getByText('분')).toBeInTheDocument()
  })

  it('leaves the pause row out when the session never stopped', () => {
    playSession()
    passTheFarewell()

    // Not "0번": a fact that did not happen gets no row, and a count of zero
    // would read as a mark out of ten (decision 013).
    expect(screen.queryByTestId('summary-paused')).toBeNull()
    expect(screen.queryByText('잠깐 멈춤')).toBeNull()
  })

  it('states the pauses as count and minutes, plainly', () => {
    playSession({
      pauses: [
        { afterMs: 1 * MINUTE, forMs: 4 * MINUTE },
        { afterMs: 6 * MINUTE, forMs: 2 * MINUTE },
      ],
    })
    passTheFarewell()

    const row = within(screen.getByTestId('summary-paused'))
    expect(row.getByText('잠깐 멈춤')).toBeInTheDocument()
    expect(row.getByText('2')).toBeInTheDocument()
    expect(row.getByText('번')).toBeInTheDocument()
    expect(row.getByText('6')).toBeInTheDocument()
    expect(row.getByText('분')).toBeInTheDocument()
  })

  it('rounds a pause of seconds up to a minute rather than reporting none', () => {
    // "1번 · 0분" reads as a contradiction: it stopped, so some time passed.
    playSession({ pauses: [{ afterMs: 1 * MINUTE, forMs: 5 * SECOND }] })
    passTheFarewell()

    const row = within(screen.getByTestId('summary-paused'))
    expect(row.getAllByText('1')).toHaveLength(2)
    expect(row.getByText('번')).toBeInTheDocument()
    expect(row.getByText('분')).toBeInTheDocument()
  })

  it('rounds the pause total to the nearest minute above that', () => {
    playSession({ pauses: [{ afterMs: 1 * MINUTE, forMs: 6 * MINUTE + 20 * SECOND }] })
    passTheFarewell()

    expect(within(screen.getByTestId('summary-paused')).getByText('6')).toBeInTheDocument()
  })

  it('says nothing about the drawings until there are drawings to count', () => {
    playSession()
    passTheFarewell()

    // The drawing loop (S2~S5) does not exist yet; an invented number would be
    // the one thing this card must never carry.
    expect(screen.queryByText('그린 그림')).toBeNull()
  })

  it('offers no gallery door while there is no gallery (decision 017)', () => {
    playSession()
    passTheFarewell()

    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: '한 번 더 정하기' })).toBeInTheDocument()
  })

  it('sends the session back to preview on a single tap', () => {
    playSession({ minutes: 30, pauses: [{ afterMs: 1 * MINUTE, forMs: 1 * MINUTE }] })
    passTheFarewell()

    // flows §7.2: a tap, not a hold — the start hold on S0 guards what follows.
    fireEvent.click(screen.getByRole('button', { name: '한 번 더 정하기' }))

    const session = sessionStore.getSnapshot()
    expect(session.startedAt).toBeNull()
    expect(session.pausedAt).toBeNull()
    expect(session.pauseCount).toBe(0)
    expect(session.pausedTotalMs).toBe(0)
    expect(session.durationMs).toBe(15 * MINUTE)
  })
})
