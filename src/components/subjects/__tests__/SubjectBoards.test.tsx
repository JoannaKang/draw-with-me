import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POP_MS, SubjectBoards } from '../SubjectBoards'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { sessionStore } from '@/lib/session/sessionStore'
import { THEMES } from '@/lib/subjects/themes'

function renderBoards(onConfirm: () => void = () => undefined) {
  return render(
    <LocaleProvider>
      <SubjectBoards onConfirm={onConfirm} />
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

/** Same beat on the variations board, where the tap is the one decision (§6.10). */
function tapCard(slug: string) {
  fireEvent.click(screen.getByTestId(`variation-card-${slug}`))
  act(() => {
    vi.advanceTimersByTime(POP_MS)
  })
}

/** The device has started this many sessions before the board is rendered. */
function seedSessionCount(count: number) {
  window.localStorage.setItem('draw-with-me.sessionCount', String(count))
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
    expect(screen.queryByTestId('variation-card-plain')).toBeNull()

    act(() => {
      vi.advanceTimersByTime(POP_MS)
    })

    expect(screen.getByTestId('variation-card-plain')).toBeInTheDocument()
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

describe('SubjectBoards — the variations board (S1b)', () => {
  it('narrows the question in the same slot, never adding a second one', () => {
    renderBoards()
    const question = screen.getByRole('heading', { name: '뭐 그리고 싶어?' })

    tapTheme('dinosaur')

    // flows §6.7: the board turns underneath one question (§6.15.1).
    expect(screen.getByRole('heading')).toBe(question)
    expect(question).toHaveTextContent('어떤 공룡을 그리고 싶어?')
    expect(screen.queryByText('뭐 그리고 싶어?')).toBeNull()
  })

  it('lays out four cards with plain first, and no others', () => {
    renderBoards()

    tapTheme('dinosaur')

    // Rotation 0: the top three of the pool, behind the plain card (§6.8).
    expect(
      screen.getAllByTestId(/^variation-card-/).map((card) => card.dataset.testid),
    ).toEqual([
      'variation-card-plain',
      'variation-card-football',
      'variation-card-swim',
      'variation-card-fire',
    ])
  })

  it('gives the plain card the theme’s own name and picture (§6.7 P4)', () => {
    renderBoards()

    tapTheme('dinosaur')
    const plain = screen.getByTestId('variation-card-plain')

    expect(within(plain).getByTestId('theme-art-dinosaur')).toBeInTheDocument()
    expect(plain).toHaveAccessibleName(/^공룡\s*Dinosaur$/)
    // No "(그냥)" badge, no smaller card: plain is one of four equals (§6.7).
    expect(within(plain).queryByTestId(/^prop-art-/)).toBeNull()
  })

  it('prints both names on a variation card, this locale first', () => {
    renderBoards()

    tapTheme('dinosaur')
    const card = screen.getByTestId('variation-card-football')

    expect(within(card).getByText('축구하는 공룡')).toBeInTheDocument()
    expect(within(card).getByText('Dinosaur playing football')).toBeInTheDocument()
  })

  it('draws the theme plus one prop, because the tracing layer is shared', () => {
    renderBoards()

    tapTheme('dinosaur')
    const card = screen.getByTestId('variation-card-swim')

    // Drawing contract 7: the four cards differ in the colouring layer only,
    // so the prop is what the child tells them apart by (§6.7).
    expect(within(card).getByTestId('theme-art-dinosaur')).toBeInTheDocument()
    expect(within(card).getByTestId('prop-art-wave')).toBeInTheDocument()
  })

  it('leaves the mode toggle where it was, on the same paper (§6.12)', () => {
    renderBoards()

    tapTheme('dinosaur')

    expect(screen.getByRole('button', { name: '고르기' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '말하기' })).toBeInTheDocument()
  })
})

describe('SubjectBoards — choosing a card (§6.10)', () => {
  it('takes the plain card as the theme itself', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)

    tapTheme('cat')
    tapCard('plain')

    // 그냥 카드는 테마 자신이다 (§6.7 P4) — 변주가 아니라 `plain`으로 건너간다.
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith('cat', 'plain')
  })

  it('takes a variation as that variation', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)

    tapTheme('cat')
    tapCard('spaceSuit')

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith('cat', 'spaceSuit')
  })

  it('stamps the chosen card first, and only then hands the choice on (§6.6)', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)
    tapTheme('cat')

    fireEvent.click(screen.getByTestId('variation-card-hat'))

    // The cards that were not chosen stay put — nothing flies away (§6.10).
    expect(screen.getByTestId('variation-card-plain')).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(POP_MS)
    })

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith('cat', 'hat')
  })

  it('keeps no stand-in of its own — S2 is the screen after this one', () => {
    renderBoards()

    tapTheme('cat')
    tapCard('plain')

    // 확정 뒤에 무엇이 오는지는 놀이 루프가 정한다. 이 화면에는 대기 판이 없다.
    expect(screen.queryByTestId('picked')).toBeNull()
  })
})

describe('SubjectBoards — "모두 보기" (§6.9)', () => {
  it('is offered on the variations board only', () => {
    renderBoards()

    expect(screen.queryByRole('button', { name: '모두 보기' })).toBeNull()

    tapTheme('dog')
    expect(screen.getByRole('button', { name: '모두 보기' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))
    expect(screen.queryByRole('button', { name: '모두 보기' })).toBeNull()
  })

  it('widens the question back out, with nothing undone', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)
    tapTheme('dog')

    fireEvent.click(screen.getByRole('button', { name: '모두 보기' }))

    expect(screen.getByRole('heading')).toHaveTextContent('뭐 그리고 싶어?')
    expect(screen.getByTestId('theme-card-dog')).toBeInTheDocument()
    expect(screen.queryByTestId('variation-card-plain')).toBeNull()
    // Nothing was decided, so nothing is being reset (§6.6).
    expect(onConfirm).not.toHaveBeenCalled()
  })
})

describe('SubjectBoards — leaving and coming back (§6.14.4)', () => {
  it('comes back to the board it left, keeping the variation context', () => {
    renderBoards()
    tapTheme('fish')

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))

    expect(screen.getByTestId('variation-card-plain')).toBeInTheDocument()
    expect(screen.getByRole('heading')).toHaveTextContent('어떤 물고기를 그리고 싶어?')
  })

  it('comes back to the theme board when that is where it left from', () => {
    renderBoards()

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))

    expect(screen.getByTestId('theme-card-fish')).toBeInTheDocument()
  })
})

describe('SubjectBoards — the pool turns between sessions (§6.8)', () => {
  it('opens on the top of the pool for a device’s first session', () => {
    seedSessionCount(1)
    renderBoards()

    tapTheme('dinosaur')

    expect(
      screen.getAllByTestId(/^variation-card-/).map((card) => card.dataset.testid),
    ).toEqual([
      'variation-card-plain',
      'variation-card-football',
      'variation-card-swim',
      'variation-card-fire',
    ])
  })

  it('turns by one for the session after it', () => {
    seedSessionCount(2)
    renderBoards()

    tapTheme('dinosaur')

    expect(
      screen.getAllByTestId(/^variation-card-/).map((card) => card.dataset.testid),
    ).toEqual([
      'variation-card-plain',
      'variation-card-swim',
      'variation-card-fire',
      'variation-card-cake',
    ])
  })

  it('shows the same three all session long, however often the theme is opened', () => {
    seedSessionCount(2)
    renderBoards()

    tapTheme('dinosaur')
    fireEvent.click(screen.getByRole('button', { name: '모두 보기' }))
    // Even if the device count moves on underneath, this session is fixed.
    seedSessionCount(9)
    tapTheme('dinosaur')

    expect(
      screen.getAllByTestId(/^variation-card-/).map((card) => card.dataset.testid),
    ).toEqual([
      'variation-card-plain',
      'variation-card-swim',
      'variation-card-fire',
      'variation-card-cake',
    ])
  })
})
