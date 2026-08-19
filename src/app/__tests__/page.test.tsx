import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Home from '../page'
import { HOLD_MS } from '@/components/HoldButton'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { sessionStore } from '@/lib/session/sessionStore'

function renderHome() {
  return render(
    <LocaleProvider>
      <Home />
    </LocaleProvider>,
  )
}

function holdStart() {
  const start = screen.getByRole('button', { name: '시작!' })
  fireEvent.pointerDown(start)
  act(() => {
    vi.advanceTimersByTime(HOLD_MS)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
  sessionStore.reset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Home', () => {
  it('opens on the session setup screen', () => {
    renderHome()

    expect(screen.getByText('얼마나 놀까요?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '시작!' })).toBeInTheDocument()
  })

  it('keeps the language toggle in the guardian strip', () => {
    renderHome()

    expect(screen.getByRole('button', { name: '한국어' })).toBeInTheDocument()
  })

  it('hands the screen over once the start hold completes', () => {
    renderHome()

    holdStart()

    expect(screen.queryByText('얼마나 놀까요?')).toBeNull()
    expect(
      screen.getByText('세션 진행 중 — 다음 단계에서 놀이 화면이 생겨요'),
    ).toBeInTheDocument()
  })

  it('keeps no timer bar on screen before the session starts', () => {
    renderHome()

    expect(screen.queryByText('남은 시간')).toBeNull()
    expect(screen.queryByTestId('timer-crayon')).toBeNull()
  })

  it('raises the crayon timer bar the moment the session starts', () => {
    renderHome()

    holdStart()

    expect(screen.getByTestId('timer-crayon')).toBeInTheDocument()
    expect(screen.getByText('남은 시간')).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
  })

  it('shows the remaining minutes falling as the wall clock moves', () => {
    renderHome()

    holdStart()
    expect(screen.getByText('15')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    expect(screen.getByText('14')).toBeInTheDocument()
  })

  it('runs the length the guardian agreed to, not the default', () => {
    renderHome()

    fireEvent.click(screen.getByRole('button', { name: /^5분/ }))
    holdStart()

    expect(screen.getByText('5')).toBeInTheDocument()
  })
})
