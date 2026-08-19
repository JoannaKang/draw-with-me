import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { PauseCover } from '../PauseCover'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { sessionStore } from '@/lib/session/sessionStore'

beforeEach(() => {
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
  sessionStore.reset()
})

function renderCover() {
  return render(
    <LocaleProvider>
      <PauseCover />
    </LocaleProvider>,
  )
}

describe('PauseCover', () => {
  it('speaks to the child and to the guardian, in that order', () => {
    renderCover()

    expect(screen.getByText('잠깐 쉬는 중')).toBeInTheDocument()
    expect(
      screen.getByText('어른이 다시 시작해 주면 이어서 놀 수 있어요'),
    ).toBeInTheDocument()
  })

  it('swallows the child’s taps without answering back', () => {
    const { container } = renderCover()
    const cover = screen.getByTestId('pause-cover')
    const before = container.innerHTML
    const state = sessionStore.getSnapshot()

    fireEvent.pointerDown(cover)
    fireEvent.pointerUp(cover)
    fireEvent.click(cover)

    // flows §5.2: no wobble, no chime, no extra line. Nothing happened.
    expect(container.innerHTML).toBe(before)
    expect(sessionStore.getSnapshot()).toBe(state)
  })

  it('offers nothing to press and raises nothing to announce', () => {
    renderCover()

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })
})
