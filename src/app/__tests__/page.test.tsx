import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Home from '../page'
import { HOLD_MS } from '@/components/HoldButton'
import { ARRIVAL_MS } from '@/components/play/PaperArrival'
import { FAREWELL_MS } from '@/components/session/SessionEnd'
import { POP_MS } from '@/components/subjects/SubjectBoards'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { sessionStore } from '@/lib/session/sessionStore'
import { categoryOfTheme } from '@/lib/subjects/categories'
import type { ThemeSlug } from '@/lib/subjects/themes'

function renderHome() {
  return render(
    <LocaleProvider>
      <Home />
    </LocaleProvider>,
  )
}

/** S1a → S1b → 확정 → 0.8초. 종이가 아이 앞에 놓인다 (scratch-loop §11.2). */
function layOutPaper(theme: ThemeSlug = 'dinosaur') {
  fireEvent.click(screen.getByTestId(`category-card-${categoryOfTheme(theme)}`))
  act(() => {
    vi.advanceTimersByTime(POP_MS)
  })
  fireEvent.click(screen.getByTestId(`design-card-${theme}-plain`))
  act(() => {
    vi.advanceTimersByTime(POP_MS)
  })
  act(() => {
    vi.advanceTimersByTime(ARRIVAL_MS)
  })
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
  drawingsStore.beginSession()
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

  it('hands the screen over to the child once the start hold completes', () => {
    renderHome()

    holdStart()

    // S0 asked the grown-up; S1 asks the child (flows §6.1).
    expect(screen.queryByText('얼마나 놀까요?')).toBeNull()
    expect(screen.getByText('뭐 그리고 싶어?')).toBeInTheDocument()
    expect(screen.getByTestId('category-card-dinosaur')).toBeInTheDocument()
  })

  it('lets a chosen card become paper — the play loop is on the child’s path', () => {
    renderHome()
    holdStart()

    fireEvent.click(screen.getByTestId('category-card-dinosaur'))
    act(() => {
      vi.advanceTimersByTime(POP_MS)
    })
    fireEvent.click(screen.getByTestId('design-card-dinosaur-plain'))
    act(() => {
      vi.advanceTimersByTime(POP_MS)
    })

    // S2 — 종이 한 장이 내려앉는다 (scratch-loop §4.2 · 결정 052의 기본값).
    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(screen.queryByTestId('picked')).toBeNull()

    act(() => {
      vi.advanceTimersByTime(ARRIVAL_MS)
    })

    // SR — 같은 자리, 같은 크기의 무대 위에서 아이가 긁기 시작한다 (§9.2 / D-43).
    // 대표 도안에는 장면이 있으므로 이 종이는 덮인 종이다 (scene-reveal §11 단계 4).
    expect(screen.getByTestId('scene-surface')).toBeInTheDocument()
    expect(screen.getByTestId('pad-row')).toBeInTheDocument()
  })

  it('shows the crayon as a preview before the session starts — grey, and nothing to hold', () => {
    renderHome()

    // flows §2.1: S0's strip carries the bar "회색조, 조작 불가". The crayon is
    // there at full length so the guardian sees what is about to start, but no
    // time is running: there is no countdown to read and no handle to stop.
    const crayon = screen.getByTestId('timer-crayon')
    expect(crayon.querySelector('.crayon-preview')).not.toBeNull()
    expect(crayon.querySelector('.crayon-ink')).toBeNull()

    expect(screen.queryByText('남은 시간')).toBeNull()
    expect(screen.queryByRole('button', { name: '길게 눌러 잠깐 멈추기' })).toBeNull()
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

describe('Home — 놀이 중 제스처 잠금 (4라운드 A · 관찰 1)', () => {
  const MINUTE = 60_000
  const shell = () => screen.getByTestId('app-shell')

  it('locks the whole play screen, not just the drawing surface', () => {
    renderHome()
    holdStart()

    // 무대 좌우 여백·중립 띠·도구 띠의 빈 자리까지 한 상자 안이다 — 손날이 어디에
    // 얹혀도 사파리가 스크롤로 가져갈 것이 없다.
    expect(shell().className).toMatch(/play-no-pan/)
    expect(shell()).toContainElement(screen.getByTestId('play-flow'))
  })

  it('leaves the guardian strip inside the lock and still working (홀드·탭)', () => {
    renderHome()
    holdStart()

    expect(shell()).toContainElement(screen.getByTestId('timer-crayon'))

    // 잠금은 CSS 한 줄(`touch-action`)이고 포인터 이벤트를 가로채지 않는다: 보호자의
    // 0.8초 홀드도, 언어 토글 탭도 잠금 안에서 그대로 성립한다.
    fireEvent.pointerDown(screen.getByRole('button', { name: '길게 눌러 잠깐 멈추기' }))
    act(() => {
      vi.advanceTimersByTime(HOLD_MS)
    })
    expect(screen.getByTestId('pause-cover')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByText('Taking a break')).toBeInTheDocument()
  })

  it('leaves S0 and S6 free — 세로로 자랄 수 있어야 하는 화면이다', () => {
    renderHome()

    // S0: 시간 설정. 내용이 뷰포트를 넘길 수 있어(min-h-dvh) 잠그면 손이 닿지 않는
    // 부분이 생긴다. 그리기가 없는 화면이라 잠글 이유도 없다.
    expect(shell().className).not.toMatch(/play-no-pan/)

    holdStart()
    act(() => {
      vi.advanceTimersByTime(15 * MINUTE)
    })

    // S6: 오늘 그린 그림 목록이 길어지는 화면. 같은 이유로 열어 둔다.
    expect(screen.getByText('오늘은 여기까지!')).toBeInTheDocument()
    expect(shell().className).not.toMatch(/play-no-pan/)
  })
})

describe('Home when the session is spent', () => {
  const MINUTE = 60_000

  function spendTheSession() {
    holdStart()
    act(() => {
      vi.advanceTimersByTime(15 * MINUTE)
    })
  }

  it('takes the crayon away and gives the screen to the goodbye', () => {
    renderHome()

    spendTheSession()

    // screen-map §0.3: L1 is gone at S6 — there is no time left to show.
    expect(screen.queryByTestId('timer-crayon')).toBeNull()
    expect(screen.queryByText('남은 시간')).toBeNull()
    expect(screen.queryByTestId('subject-boards')).toBeNull()
    expect(screen.getByText('오늘은 여기까지!')).toBeInTheDocument()
  })

  it('turns to the grown-up on its own, and back to S0 on a tap', () => {
    renderHome()
    spendTheSession()

    act(() => {
      vi.advanceTimersByTime(FAREWELL_MS)
    })
    expect(screen.getByText('오늘의 그리기')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '한 번 더 정하기' }))

    // The round closes where it opened (flows §2.5 `idle`).
    expect(screen.getByText('얼마나 놀까요?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '시작!' })).toBeInTheDocument()
    expect(screen.queryByText('오늘의 그리기')).toBeNull()
  })
})

describe('Home — 오늘 그린 그림 (play-loop §8.4 / D-58)', () => {
  const MINUTE = 60_000

  it('요약이 세션 중 펼친 종이 수를 그대로 적는다', () => {
    renderHome()
    holdStart()

    // 한 획도 긋지 않고 시계가 끝나도 — 그래도 종이 한 장이다 (§11.3).
    layOutPaper('dinosaur')

    act(() => {
      vi.advanceTimersByTime(15 * MINUTE)
    })
    act(() => {
      vi.advanceTimersByTime(FAREWELL_MS)
    })

    expect(screen.getByText('그린 그림')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('개')).toBeInTheDocument()
  })

  it('한 장도 펼치지 않은 세션에는 그 행이 없다 (결정 037 — 사실이 없으면 행도 없다)', () => {
    renderHome()
    holdStart()

    act(() => {
      vi.advanceTimersByTime(15 * MINUTE)
    })
    act(() => {
      vi.advanceTimersByTime(FAREWELL_MS)
    })

    expect(screen.getByTestId('session-summary')).toBeInTheDocument()
    expect(screen.queryByTestId('summary-drawings')).toBeNull()
    expect(screen.queryByText('그린 그림')).toBeNull()
  })

  it('마무리 10초에 펼친 종이도 한 장으로 센다 (§8.1 wrapUp)', () => {
    renderHome()
    holdStart()

    act(() => {
      vi.advanceTimersByTime(15 * MINUTE - 10_000)
    })
    layOutPaper('cat')

    expect(drawingsStore.getSnapshot()).toHaveLength(1)

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    act(() => {
      vi.advanceTimersByTime(FAREWELL_MS)
    })

    expect(screen.getByText('그린 그림')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })
})

describe('Home while paused', () => {
  function holdHandle(name: string) {
    fireEvent.pointerDown(screen.getByRole('button', { name }))
    act(() => {
      vi.advanceTimersByTime(HOLD_MS)
    })
  }

  it('lays the paper cover over the child’s area, and lifts it on resume', () => {
    renderHome()
    holdStart()

    expect(screen.queryByTestId('pause-cover')).toBeNull()

    holdHandle('길게 눌러 잠깐 멈추기')

    expect(screen.getByTestId('pause-cover')).toBeInTheDocument()
    expect(screen.getByText('잠깐 쉬는 중')).toBeInTheDocument()
    // flows §6.13 `covered`: the boards and the mode toggle go under the sheet
    // together — the cover absorbs the taps by being there.
    expect(screen.getByTestId('subject-boards')).toBeInTheDocument()

    holdHandle('길게 눌러 다시 놀기')

    expect(screen.queryByTestId('pause-cover')).toBeNull()
    expect(screen.queryByText('잠깐 쉬는 중')).toBeNull()
  })

  it('keeps the guardian strip working underneath — the crayon and the toggle', () => {
    renderHome()
    holdStart()
    holdHandle('길게 눌러 잠깐 멈추기')

    // flows §5.2: the cover takes the child's area only.
    expect(screen.getByTestId('timer-crayon')).toBeInTheDocument()
    expect(screen.getByText('남은 시간')).toBeInTheDocument()

    // A pause is exactly when a guardian reaches for these (flows §5.2).
    fireEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(screen.getByText('Taking a break')).toBeInTheDocument()
  })
})
