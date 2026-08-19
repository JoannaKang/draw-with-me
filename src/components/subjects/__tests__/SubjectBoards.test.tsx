import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POP_MS, SubjectBoards } from '../SubjectBoards'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { sessionStore } from '@/lib/session/sessionStore'
import { THEMES } from '@/lib/subjects/themes'

function renderBoards() {
  return render(
    <LocaleProvider>
      <SubjectBoards />
    </LocaleProvider>,
  )
}

/** The pop is a beat of its own; the board only turns once it is over (§6.6). */
function tapTheme(slug: string) {
  fireEvent.click(screen.getByTestId(`theme-card-${slug}`))
  act(() => {
    vi.advanceTimersByTime(POP_MS)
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

describe('SubjectBoards — the shared question', () => {
  it('asks the one question, and asks it once', () => {
    renderBoards()

    expect(screen.getByText('뭐 그리고 싶어?')).toBeInTheDocument()
  })

  it('keeps the question in place when the paper turns', () => {
    renderBoards()
    const heading = screen.getByText('뭐 그리고 싶어?')

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))

    // flows §6.15.1: the same element, not a second copy of the same words.
    expect(screen.getByText('뭐 그리고 싶어?')).toBe(heading)
  })

  it('leaves the grown-up a quiet line, and an arrow that is only a drawing', () => {
    renderBoards()

    expect(screen.getByText('아이가 말하면 어른이 적어 주세요')).toBeInTheDocument()
    expect(screen.getByTestId('guardian-arrow')).toBeInTheDocument()
    expect(
      within(screen.getByTestId('guardian-arrow')).queryByRole('button'),
    ).toBeNull()
  })
})

describe('SubjectBoards — the theme board', () => {
  it('lays out all eight themes', () => {
    renderBoards()

    for (const theme of THEMES) {
      expect(screen.getByTestId(`theme-card-${theme.slug}`)).toBeInTheDocument()
    }
  })

  it('prints both languages on every card, this locale first', () => {
    renderBoards()
    const card = screen.getByTestId('theme-card-dinosaur')

    expect(within(card).getByText('공룡')).toBeInTheDocument()
    expect(within(card).getByText('Dinosaur')).toBeInTheDocument()
  })

  it('flips the pair when the guardian switches language', () => {
    renderBoards()

    act(() => {
      localeStore.set('en-GB')
    })
    const card = screen.getByTestId('theme-card-butterfly')

    expect(within(card).getByText('Butterfly')).toBeInTheDocument()
    expect(within(card).getByText('나비')).toBeInTheDocument()
  })

  it('gives the picture to the eye and the words to the ear', () => {
    renderBoards()
    const card = screen.getByTestId('theme-card-cat')

    // The child picks by the drawing; the names are what a grown-up reads out.
    expect(within(card).getByTestId('theme-art-cat')).toBeInTheDocument()
    // Both names, this locale's first. The separator is a line break on screen;
    // jsdom has no stylesheet, so only the order is asserted here.
    expect(card).toHaveAccessibleName(/^고양이\s*Cat$/)
  })

  it('tilts the paper but never the tap target (tone & manner §7)', () => {
    renderBoards()

    for (const theme of THEMES) {
      const card = screen.getByTestId(`theme-card-${theme.slug}`)
      const tilt = within(card).getByTestId('theme-card-tilt')

      expect(card.className).not.toMatch(/rotate-/)
      expect(tilt.className).toMatch(/rotate-/)
    }
  })
})

describe('SubjectBoards — tapping a theme', () => {
  it('stamps the card first, and turns the paper after', () => {
    renderBoards()

    fireEvent.click(screen.getByTestId('theme-card-dinosaur'))

    // Mid-pop the board is still the board — nothing has been decided yet.
    expect(screen.getByTestId('theme-card-dinosaur')).toBeInTheDocument()
    expect(screen.queryByText('변주판은 다음 단계에서 생겨요')).toBeNull()

    act(() => {
      vi.advanceTimersByTime(POP_MS)
    })

    expect(screen.getByText('변주판은 다음 단계에서 생겨요')).toBeInTheDocument()
    expect(screen.getByTestId('theme-art-dinosaur')).toBeInTheDocument()
    expect(screen.queryByTestId('theme-card-cat')).toBeNull()
  })

  it('writes nothing to the session — a theme is not a decision yet (§6.6)', () => {
    renderBoards()
    const before = sessionStore.getSnapshot()

    tapTheme('fish')

    expect(sessionStore.getSnapshot()).toBe(before)
  })
})

describe('SubjectBoards — the mode toggle', () => {
  it('opens on the picking board, whatever happened last time (§6.14.4)', () => {
    renderBoards()

    expect(screen.getByRole('button', { name: '고르기' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '말하기' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('turns to the waiting scene, and back again', () => {
    renderBoards()

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))

    expect(screen.getByTestId('listening-pencil')).toBeInTheDocument()
    expect(screen.queryByTestId('theme-card-dog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '고르기' }))

    expect(screen.getByTestId('theme-card-dog')).toBeInTheDocument()
    expect(screen.queryByTestId('listening-pencil')).toBeNull()
  })

  it('does nothing at all when the front tab is tapped again (§6.14.2)', () => {
    const { container } = renderBoards()
    const before = container.innerHTML

    fireEvent.click(screen.getByRole('button', { name: '고르기' }))

    // Choosing what is already chosen is a no-op, not a mistake (PRD 4.2).
    expect(container.innerHTML).toBe(before)
  })
})

describe('SubjectBoards — the waiting scene', () => {
  function showWritingBoard() {
    renderBoards()
    fireEvent.click(screen.getByRole('button', { name: '말하기' }))
  }

  it('sets out a pencil and an empty line, and no keyboard at all', () => {
    showWritingBoard()

    expect(screen.getByTestId('listening-pencil')).toBeInTheDocument()
    expect(screen.getByTestId('writing-line')).toBeInTheDocument()
    // flows §6.15.1: the line is a drawing, not a field, and `그려줘!` only
    // exists past the keyboard gate.
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('leaves the two tabs as the only things that can be pressed', () => {
    showWritingBoard()

    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      '고르기',
      '말하기',
    ])
  })

  it('lets the pencil be tapped without anything happening (§6.16 rows 3-4)', () => {
    showWritingBoard()
    const state = sessionStore.getSnapshot()

    fireEvent.pointerDown(screen.getByTestId('listening-pencil'))
    fireEvent.click(screen.getByTestId('listening-pencil'))
    fireEvent.click(screen.getByTestId('writing-line'))

    expect(sessionStore.getSnapshot()).toBe(state)
    expect(screen.getByTestId('listening-pencil')).toBeInTheDocument()
    expect(screen.getByTestId('writing-line')).toBeInTheDocument()
  })
})
