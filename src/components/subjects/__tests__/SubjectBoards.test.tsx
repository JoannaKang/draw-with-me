import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POP_MS, SubjectBoards } from '../SubjectBoards'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { sessionStore } from '@/lib/session/sessionStore'
import { CATEGORIES } from '@/lib/subjects/categories'
import { categoryBlock } from '@/lib/subjects/playlist'

function renderBoards(onConfirm: () => void = () => undefined) {
  return render(
    <LocaleProvider>
      <SubjectBoards onConfirm={onConfirm} />
    </LocaleProvider>,
  )
}

/** The pop is a beat of its own; the board only turns once it is over (§6.6). */
function tapCategory(slug: string) {
  fireEvent.click(screen.getByTestId(`category-card-${slug}`))
  act(() => {
    vi.advanceTimersByTime(POP_MS)
  })
}

/** Same beat on the design board, where the tap is the one decision (§6.10). */
function tapDesign(id: string) {
  fireEvent.click(screen.getByTestId(`design-card-${id}`))
  act(() => {
    vi.advanceTimersByTime(POP_MS)
  })
}

const cardIds = (kind: 'category' | 'design') =>
  screen
    .getAllByTestId(new RegExp(`^${kind}-card-`))
    .map((card) => card.dataset.testid!.replace(`${kind}-card-`, ''))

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

describe('SubjectBoards — the category board (S1a)', () => {
  it('lays out the categories that have art, in catalogue order', () => {
    renderBoards()

    // scratch-loop §8.5: a category with no art has no square at all — no grey
    // tile, no "coming soon", nothing to press that answers nothing. 우주 was
    // that empty square until the rocket arrived (장면 스크래치 1단계); now the
    // board is six, and the rule is still what keeps an artless category off it.
    expect(cardIds('category')).toEqual([
      'dinosaur',
      'animal',
      'vehicle',
      'nature',
      'sea',
      'space',
    ])
  })

  it('prints both languages on every card, this locale first', () => {
    renderBoards()
    const card = screen.getByTestId('category-card-dinosaur')

    expect(within(card).getByText('공룡')).toBeInTheDocument()
    expect(within(card).getByText('Dinosaurs')).toBeInTheDocument()
    expect(card).toHaveAccessibleName(/^공룡\s*Dinosaurs$/)
  })

  it('flips the pair when the guardian switches language', () => {
    renderBoards()

    act(() => {
      localeStore.set('en-GB')
    })
    const card = screen.getByTestId('category-card-sea')

    expect(within(card).getByText('Sea')).toBeInTheDocument()
    expect(within(card).getByText('바다')).toBeInTheDocument()
  })

  it('shows the lead design’s own drawing, never a symbol for the group', () => {
    renderBoards()

    // §8.4: a two-year-old cannot read "dinosaurs" from a footprint. The
    // picture is the drawing that will arrive first (R8), so the card is a
    // promise the next sheet of paper keeps.
    expect(
      within(screen.getByTestId('category-card-dinosaur')).getByTestId(
        'design-art-dinosaur-plain',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('category-card-animal')).getByTestId(
        'design-art-cat-plain',
      ),
    ).toBeInTheDocument()
  })

  it('stacks blank sheets behind the card, one per paper still to come', () => {
    renderBoards()

    // §8.4 겹친 장 수 = min(2, 블록의 남은 장 수). A category holding one
    // design does not pretend to be a bundle.
    const sheets = (slug: string) =>
      within(screen.getByTestId(`category-card-${slug}`)).queryAllByTestId(
        'stacked-sheet',
      ).length

    expect(sheets('dinosaur')).toBe(2)
    expect(sheets('nature')).toBe(2)
    expect(sheets('animal')).toBe(2)
    expect(sheets('vehicle')).toBe(0)
    expect(sheets('sea')).toBe(0)
  })

  it('keeps the stacked sheets blank — no picture is promised twice', () => {
    renderBoards()

    for (const sheet of within(
      screen.getByTestId('category-card-dinosaur'),
    ).getAllByTestId('stacked-sheet')) {
      expect(sheet).toBeEmptyDOMElement()
    }
  })

  it('tilts the paper but never the tap target (tone & manner §7)', () => {
    renderBoards()

    for (const slug of cardIds('category')) {
      const card = screen.getByTestId(`category-card-${slug}`)
      const tilt = within(card).getByTestId('card-tilt')

      expect(card.className).not.toMatch(/rotate-/)
      expect(tilt.className).toMatch(/rotate-/)
    }
  })
})

describe('SubjectBoards — tapping a category', () => {
  it('stamps the card first, and turns the paper after', () => {
    renderBoards()

    fireEvent.click(screen.getByTestId('category-card-dinosaur'))

    // Mid-pop the board is still the board — nothing has been decided yet.
    expect(screen.getByTestId('category-card-dinosaur')).toBeInTheDocument()
    expect(screen.queryByTestId('design-card-dinosaur-plain')).toBeNull()

    act(() => {
      vi.advanceTimersByTime(POP_MS)
    })

    expect(screen.getByTestId('design-card-dinosaur-plain')).toBeInTheDocument()
    expect(screen.queryByTestId('category-card-animal')).toBeNull()
  })

  it('writes nothing to the session — a category is not a decision yet (§6.6)', () => {
    renderBoards()
    const before = sessionStore.getSnapshot()

    tapCategory('sea')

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
    expect(screen.queryByTestId('category-card-animal')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '고르기' }))

    expect(screen.getByTestId('category-card-animal')).toBeInTheDocument()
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

describe('SubjectBoards — the design board (S1b)', () => {
  it('asks the one short question, in the same slot (§12.6 개정)', () => {
    renderBoards()
    const question = screen.getByRole('heading', { name: '뭐 그리고 싶어?' })

    tapCategory('dinosaur')

    // 카테고리 이름은 방금 고른 카드가 이미 말했다 — 되풀이하지 않는다.
    expect(screen.getByRole('heading')).toBe(question)
    expect(question).toHaveTextContent('뭐 그릴까?')
    expect(screen.queryByText('뭐 그리고 싶어?')).toBeNull()
  })

  it('lays out this session’s block, lead first, in the order it will arrive', () => {
    renderBoards()

    tapCategory('dinosaur')

    // §8.4: 이 판이 보여주는 것은 그 세션의 블록 그대로다 — 카드 넉 장이 곧
    // 이어서 올 넉 장이다.
    const block = categoryBlock(CATEGORIES[0]!, 0)
    expect(cardIds('design')).toEqual(
      block.papers.map((paper) => `${paper.theme}-${paper.variationKey}`),
    )
    expect(cardIds('design')).toEqual([
      'dinosaur-plain',
      'dinosaur-stegosaurus',
      'dinosaur-pteranodon',
      'dinosaur-triceratops',
    ])
  })

  it('shows as many cards as the block holds, and no empty seats', () => {
    renderBoards()

    // 자산 게이트로 얇아진 블록은 얇은 채로 선다 — 회색 칸을 채워 넣지 않는다.
    tapCategory('animal')
    expect(cardIds('design')).toEqual(['cat-plain', 'dog-plain', 'elephant-plain'])

    fireEvent.click(screen.getByRole('button', { name: '모두 보기' }))
    tapCategory('sea')
    expect(cardIds('design')).toEqual(['fish-plain'])
  })

  it('gives every card the design’s own drawing and its own name pair', () => {
    renderBoards()

    tapCategory('dinosaur')
    const lead = screen.getByTestId('design-card-dinosaur-plain')
    const stego = screen.getByTestId('design-card-dinosaur-stegosaurus')

    // 대표 공룡의 이름표는 「브라키오사우루스」다 (결정 060) — 무리 이름 "공룡"은
    // S1a 카드가 부른다.
    expect(lead).toHaveAccessibleName(/^브라키오사우루스\s*Brachiosaurus$/)
    expect(within(lead).getByTestId('design-art-dinosaur-plain')).toBeInTheDocument()

    // 종은 자기 이름을 가진 자기 그림이다 (결정 061).
    expect(stego).toHaveAccessibleName(/^스테고사우루스\s*Stegosaurus$/)
    expect(
      within(stego).getByTestId('design-art-dinosaur-stegosaurus'),
    ).toBeInTheDocument()
  })

  it('keeps a long name on one line by stepping the whole board down', () => {
    renderBoards()

    tapCategory('dinosaur')

    // 「브라키오사우루스」 여덟 자가 꺾이지 않게 크기가 한 단계 내려가고, 그 크기를
    // 판의 네 카드가 함께 쓴다 — 카드마다 글자 크기가 다르면 판이 어수선해진다.
    const sizes = screen
      .getAllByTestId('card-name')
      .map((name) => name.className.match(/text-(?:2xl|xl|lg)\b/)![0])

    expect(new Set(sizes).size).toBe(1)
    expect(sizes[0]).toBe('text-xl')
  })

  it('leaves a board of short names at the full size', () => {
    renderBoards()

    tapCategory('sea')

    expect(screen.getByTestId('card-name').className).toMatch(/\btext-2xl\b/)
  })

  it('never steps the category names down — they are short by design (§8.4)', () => {
    renderBoards()

    expect(
      within(screen.getByTestId('category-card-dinosaur')).getByText('공룡').className,
    ).toMatch(/\btext-2xl\b/)
  })

  it('leaves the mode toggle where it was, on the same paper (§6.12)', () => {
    renderBoards()

    tapCategory('dinosaur')

    expect(screen.getByRole('button', { name: '고르기' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '말하기' })).toBeInTheDocument()
  })
})

describe('SubjectBoards — choosing a card (§6.10)', () => {
  it('hands on the design the child pointed at', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)

    tapCategory('animal')
    tapDesign('dog-plain')

    // 대표 도안은 테마 자신이라 `plain`으로 건너간다 (§6.7 P4 그대로).
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith('dog', 'plain')
  })

  it('hands on a species as that species', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)

    tapCategory('dinosaur')
    tapDesign('dinosaur-pteranodon')

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith('dinosaur', 'pteranodon')
  })

  it('stamps the chosen card first, and only then hands the choice on (§6.6)', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)
    tapCategory('dinosaur')

    fireEvent.click(screen.getByTestId('design-card-dinosaur-triceratops'))

    // The cards that were not chosen stay put — nothing flies away (§6.10).
    expect(screen.getByTestId('design-card-dinosaur-plain')).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(POP_MS)
    })

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith('dinosaur', 'triceratops')
  })

  it('keeps no stand-in of its own — S2 is the screen after this one', () => {
    renderBoards()

    tapCategory('nature')
    tapDesign('flower-plain')

    // 확정 뒤에 무엇이 오는지는 놀이 루프가 정한다. 이 화면에는 대기 판이 없다.
    expect(screen.queryByTestId('picked')).toBeNull()
  })
})

describe('SubjectBoards — "모두 보기" (§6.9)', () => {
  it('is offered on the design board only', () => {
    renderBoards()

    expect(screen.queryByRole('button', { name: '모두 보기' })).toBeNull()

    tapCategory('nature')
    expect(screen.getByRole('button', { name: '모두 보기' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))
    expect(screen.queryByRole('button', { name: '모두 보기' })).toBeNull()
  })

  it('widens the question back out, with nothing undone', () => {
    const onConfirm = vi.fn()
    renderBoards(onConfirm)
    tapCategory('nature')

    fireEvent.click(screen.getByRole('button', { name: '모두 보기' }))

    expect(screen.getByRole('heading')).toHaveTextContent('뭐 그리고 싶어?')
    expect(screen.getByTestId('category-card-nature')).toBeInTheDocument()
    expect(screen.queryByTestId('design-card-flower-plain')).toBeNull()
    // Nothing was decided, so nothing is being reset (§6.6).
    expect(onConfirm).not.toHaveBeenCalled()
  })
})

describe('SubjectBoards — leaving and coming back (§6.14.4)', () => {
  it('comes back to the board it left, keeping the category context', () => {
    renderBoards()
    tapCategory('sea')

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))

    expect(screen.getByTestId('design-card-fish-plain')).toBeInTheDocument()
    expect(screen.getByRole('heading')).toHaveTextContent('뭐 그릴까?')
  })

  it('comes back to the category board when that is where it left from', () => {
    renderBoards()

    fireEvent.click(screen.getByRole('button', { name: '말하기' }))
    fireEvent.click(screen.getByRole('button', { name: '고르기' }))

    expect(screen.getByTestId('category-card-sea')).toBeInTheDocument()
  })
})

describe('SubjectBoards — the block turns between sessions (§8.4 회전 표)', () => {
  it('opens on the top of the pool for a device’s first session', () => {
    seedSessionCount(1)
    renderBoards()

    tapCategory('nature')

    // 대표(꽃)는 고정, 나머지는 풀에서 연속으로 밀어 고른다.
    expect(cardIds('design')).toEqual([
      'flower-plain',
      'butterfly-plain',
      'apple-plain',
    ])
  })

  it('turns by one for the session after it', () => {
    seedSessionCount(2)
    renderBoards()

    tapCategory('nature')

    expect(cardIds('design')).toEqual([
      'flower-plain',
      'apple-plain',
      'butterfly-plain',
    ])
  })

  it('shows the same cards all session long, however often it is opened', () => {
    seedSessionCount(2)
    renderBoards()

    tapCategory('nature')
    fireEvent.click(screen.getByRole('button', { name: '모두 보기' }))
    // Even if the device count moves on underneath, this session is fixed.
    seedSessionCount(9)
    tapCategory('nature')

    expect(cardIds('design')).toEqual([
      'flower-plain',
      'apple-plain',
      'butterfly-plain',
    ])
  })
})
