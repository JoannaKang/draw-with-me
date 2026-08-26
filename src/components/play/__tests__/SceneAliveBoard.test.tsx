import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ARRIVING_MS } from '../AliveStage'
import type { SceneArtwork } from '../SceneBoard'
import { SceneAliveBoard } from '../SceneAliveBoard'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { MIN_WATCH_MS, QUIET_MS } from '@/lib/play/useAutoNextPaper'
import { sceneArtOf } from '@/lib/subjects/sceneArt'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'

/**
 * S5 살아나기 — **배경이 남는다** (scene-reveal §8).
 *
 * 무대에 오르는 것만 달라진다 (엔진은 결정 044·049 그대로). 남는 것은 장면 그대로 —
 * 배경 선화 + 아이가 칠한 색 + 아직 덮인 자리 + 이름표 — 이고, 움직이는 것은 주인공
 * 하나다: 아이가 칠한 색과 주인공 선화가 한 덩어리로.
 *
 * "아이가 칠한 공룡이 아이가 칠한 하늘 아래로 화산 앞을 지나간다" — 살아난 것이
 * 어딘가에 산다 (PRD 2장 물활론적 사고).
 */

const SCENE = sceneArtOf('dinosaur')!

const ARTWORK: SceneArtwork = {
  theme: 'dinosaur',
  variationKey: 'plain',
  silhouette: silhouetteArtOf('dinosaur', 'plain'),
  scene: SCENE,
  marks: [
    { d: 'M 100 200 L 900 200', colour: 'blue', width: 160 },
    { d: 'M 700 600 L 1200 600', colour: 'green', width: 160 },
  ],
  revealed: true,
}

function mount(props: { paused?: boolean; onNextPaper?: () => void; onDrawAgain?: () => void } = {}) {
  return render(
    <LocaleProvider>
      <SceneAliveBoard
        artwork={ARTWORK}
        motion="run"
        paused={props.paused}
        onDrawAgain={props.onDrawAgain ?? (() => {})}
        onNextPaper={props.onNextPaper ?? (() => {})}
      />
    </LocaleProvider>,
  )
}

function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SceneAliveBoard — 무대에 오르는 것 (§8)', () => {
  it('종이가 그대로 무대에 남는다 — 손그림 무대를 깔지 않는다', () => {
    mount()

    expect(screen.getByTestId('scene-alive-paper')).toBeInTheDocument()
    /* 배경이 둘이면 무엇이 무대인지 알 수 없다 — 장면이 이미 무대다. */
    expect(screen.queryByTestId('alive-backdrop')).toBeNull()
  })

  it('남는 종이에는 덮인 자리도 아이의 색도 그대로 있다', () => {
    mount()

    const paper = screen.getByTestId('scene-alive-paper')
    expect(paper.querySelector('[data-testid="scene-cover"]')).not.toBeNull()
    expect(paper.querySelectorAll('[data-testid="scene-marks"] path')).toHaveLength(2)
  })

  /** 주인공은 일어나서 걸어 나간다 — 종이에 남은 것은 그가 서 있던 자리뿐이다. */
  it('남는 종이에 주인공 선화는 없다', () => {
    mount()

    expect(
      screen.getByTestId('scene-alive-paper').querySelector('[data-testid="scene-hero"]'),
    ).toBeNull()
  })

  it('움직이는 것은 주인공 하나다 — 아이의 색과 선화가 한 덩어리로', () => {
    mount()

    const moving = screen.getByTestId('alive-artwork')
    const hero = screen.getByTestId('scene-alive-hero')

    expect(moving).toContainElement(hero)
    expect(hero.querySelector('[data-testid="scene-hero"]')).not.toBeNull()
    /* 아이가 칠한 색이 주인공 형상에 오려져 함께 간다 (§8 움직이는 것). */
    expect(hero.querySelectorAll('[data-colour]').length).toBe(2)
  })

  /** 축소하지 않는다 (§8) — 주인공은 이미 무대의 15~20%(N3)라 돌 자리가 있다. */
  it('무대에 오르며 작아지지 않는다', () => {
    mount()

    expect(screen.getByTestId('alive-artwork').className).toBe('play-alive-artwork-asis')
  })

  it('이름표가 따라오고 뱃지가 찍힌다', () => {
    mount()

    expect(screen.getByTestId('scratch-name')).toHaveTextContent('브라키오사우루스')
    expect(screen.getByTestId('alive-badge')).toHaveTextContent('살아났다!')
  })
})

describe('SceneAliveBoard — 나가는 두 시계 (§7.2 계승)', () => {
  it('20초 동안 아무 일도 없으면 다음 종이가 온다', () => {
    const onNextPaper = vi.fn()
    mount({ onNextPaper })

    tick(MIN_WATCH_MS - 1)
    expect(onNextPaper).not.toHaveBeenCalled()

    tick(1)
    expect(onNextPaper).toHaveBeenCalledTimes(1)
  })

  it('놀고 있는 아이에게서는 오지 않는다 — 탭이 시계를 되감는다', () => {
    const onNextPaper = vi.fn()
    mount({ onNextPaper })

    tick(MIN_WATCH_MS - 1_000)
    fireEvent.pointerDown(screen.getByTestId('alive-stage'))
    tick(QUIET_MS - 1)
    expect(onNextPaper).not.toHaveBeenCalled()

    tick(1)
    expect(onNextPaper).toHaveBeenCalledTimes(1)
  })

  it('커버 아래에서는 시계가 멈춘다 (§9.4)', () => {
    const onNextPaper = vi.fn()
    mount({ paused: true, onNextPaper })

    tick(10 * MIN_WATCH_MS)

    expect(onNextPaper).not.toHaveBeenCalled()
  })

  it('「또 그리기」로 나가면 시계가 다시 부르지 않는다', () => {
    const onDrawAgain = vi.fn()
    const onNextPaper = vi.fn()
    mount({ onDrawAgain, onNextPaper })
    tick(ARRIVING_MS)

    fireEvent.click(screen.getByTestId('draw-again'))
    tick(10 * MIN_WATCH_MS)

    expect(onDrawAgain).toHaveBeenCalledTimes(1)
    expect(onNextPaper).not.toHaveBeenCalled()
  })
})
