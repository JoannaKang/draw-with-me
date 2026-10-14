import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ARRIVING_MS } from '../AliveStage'
import type { ScratchArtwork } from '../FillingBoard'
import { MIN_WATCH_MS, QUIET_MS, ScratchAliveBoard } from '../ScratchAliveBoard'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { crayonVar } from '@/lib/paint/palette'
import {
  IDENTITY_WIDTH,
  OUTLINE_WIDTH,
  silhouetteArtFor,
} from '@/lib/subjects/silhouette'

/**
 * S5 살아나는 그림 — 단계 1의 겹 (scratch-loop §7.1 · §7.2).
 *
 * 무대에 오르는 것은 **아이의 채움 한 겹 + 윤곽 한 겹**이다 (§7.1). 그리고 이 화면에는
 * 나가는 길이 셋 있다: 아이의 「또 그리기」, 보호자의 「고르는 판」(플로우가 든다),
 * 그리고 **아무도 아무것도 하지 않을 때 저절로 오는 다음 종이**.
 */

const artwork: ScratchArtwork = {
  theme: 'cat',
  variationKey: 'hat',
  silhouette: silhouetteArtFor('cat'),
  marks: [
    { d: 'M 200 200 L 900 400', colour: 'red', width: 160 },
    { d: 'M 300 700 L 1200 750', colour: 'blue', width: 160 },
  ],
  revealed: true,
}

function mount(
  props: {
    artwork?: ScratchArtwork
    paused?: boolean
    onDrawAgain?: () => void
    onNextPaper?: () => void
  } = {},
) {
  return render(
    <LocaleProvider>
      <ScratchAliveBoard
        artwork={props.artwork ?? artwork}
        motion="walk"
        paused={props.paused}
        onDrawAgain={props.onDrawAgain ?? (() => undefined)}
        onNextPaper={props.onNextPaper ?? (() => undefined)}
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
  localeStore.reset()
  localeStore.set('ko')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('ScratchAliveBoard — 무대에 오르는 두 겹 (§7.1 · §11.1)', () => {
  it('아이가 칠한 그대로가 실루엣에 오려져 무대에 선다', () => {
    mount()

    const marks = screen.getByTestId('scratch-alive-marks')
    const drawn = marks.querySelectorAll('path[data-colour]')
    expect(drawn).toHaveLength(2)
    expect(drawn[0]).toHaveAttribute('stroke', crayonVar('red'))
    expect(drawn[1]).toHaveAttribute('stroke', crayonVar('blue'))
    /* 오려냄 = clip 하나. 좌표는 하나도 잘리지 않는다 (§6.3 · PRD 4.7). */
    expect(marks.querySelector('g[clip-path]')).not.toBeNull()
  })

  it('윤곽 한 겹이 함께 오른다 — 그림을 성립시키는 선 (§10.1 ②)', () => {
    mount()

    /* 획만 센다 — 채운 경로(`data-fill`, 결정 076)는 같은 겹의 다른 문법이다. */
    const outline = screen.getByTestId('scratch-alive-outline')
    expect(outline.querySelectorAll('path[data-edge]').length).toBe(
      silhouetteArtFor('cat').outlines.length,
    )
  })

  /**
   * 채운 점도 무대에 오른다 (결정 067).
   *
   * SF의 마지막 프레임에 찍혀 있던 눈이 무대에서 사라지면 얼굴이 없는 그림이 걸어
   * 다닌다 — 같은 그림이 무대에 오르는 것이라는 결정 044가 점에도 그대로다.
   */
  it('채운 점도 같은 겹에 오른다 (결정 067)', () => {
    mount({
      artwork: {
        ...artwork,
        silhouette: {
          ...silhouetteArtFor('cat'),
          dots: [{ cx: 1394, cy: 374, r: 50 }],
        },
      },
    })

    const drawn = screen.getByTestId('scratch-alive-outline').querySelectorAll('circle')
    expect(drawn).toHaveLength(1)
    expect(drawn[0].getAttribute('cx')).toBe('1394')
    expect(drawn[0]).toHaveClass('play-scratch-dot')
  })

  /**
   * 채운 경로도 같은 겹에 오른다 (결정 076) — 눈이 무대에서 사라지면 얼굴 없는 그림이
   * 걸어 다닌다. 반사광 구멍이 살도록 짝수-홀수 채움이고, 점보다 먼저 깔린다.
   */
  it('채운 경로도 같은 겹에, 짝수-홀수로, 점보다 먼저 오른다 (결정 076)', () => {
    const eye = 'M 1300 300 C 1400 300 1400 400 1300 400 Z M 1320 320 C 1340 320 1340 340 1320 340 Z'
    mount({
      artwork: {
        ...artwork,
        silhouette: {
          ...silhouetteArtFor('cat'),
          fills: [eye],
          dots: [{ cx: 1394, cy: 374, r: 50 }],
        },
      },
    })

    const layer = screen.getByTestId('scratch-alive-outline')
    const drawn = layer.querySelectorAll('path[data-fill]')
    expect(drawn).toHaveLength(1)
    expect(drawn[0].getAttribute('d')).toBe(eye)
    expect(drawn[0]).toHaveAttribute('fill-rule', 'evenodd')
    expect(drawn[0]).toHaveClass('play-scratch-dot')

    const last = Array.from(layer.children).map((node) => node.tagName)
    expect(last.slice(-2)).toEqual(['path', 'circle'])
  })

  /** 생략 힌트(`minorOutlines`)는 카드만의 것이다 — 무대는 자산의 획을 전부 올린다. */
  it('작은 획 힌트가 있어도 윤곽을 전부 올린다 (카드 전용 힌트)', () => {
    const cat = silhouetteArtFor('cat')
    mount({ artwork: { ...artwork, silhouette: { ...cat, minorOutlines: [1] } } })

    expect(
      screen.getByTestId('scratch-alive-outline').querySelectorAll('path[data-edge]'),
    ).toHaveLength(cat.outlines.length)
  })

  it('점이 없는 도안에는 아무것도 더 그리지 않는다', () => {
    const cat = silhouetteArtFor('cat')
    mount({
      artwork: {
        ...artwork,
        silhouette: { theme: cat.theme, silhouette: cat.silhouette, outlines: cat.outlines },
      },
    })

    expect(
      screen.getByTestId('scratch-alive-outline').querySelectorAll('circle'),
    ).toHaveLength(0)
    expect(
      screen.getByTestId('scratch-alive-outline').querySelectorAll('path[data-fill]'),
    ).toHaveLength(0)
  })

  /**
   * 무대에 오른 윤곽은 SF의 마지막 프레임과 **같은 굵기**여야 한다 (결정 044 · 058).
   * 굵기는 두 화면이 각자 적어 두는 수가 아니라 자산 레이어의 상수 하나에서 온다.
   */
  it('경계는 OUTLINE_WIDTH, 정체성 획은 IDENTITY_WIDTH로 오른다 (결정 058)', () => {
    mount()

    const drawn = Array.from(
      screen.getByTestId('scratch-alive-outline').querySelectorAll('path[data-edge]'),
    )

    expect(drawn).toHaveLength(silhouetteArtFor('cat').outlines.length)
    expect(drawn[0]).toHaveAttribute('data-edge', 'boundary')
    expect(Number(drawn[0].getAttribute('stroke-width'))).toBe(OUTLINE_WIDTH)

    for (const path of drawn.slice(1)) {
      expect(path).toHaveAttribute('data-edge', 'identity')
      expect(Number(path.getAttribute('stroke-width'))).toBe(IDENTITY_WIDTH)
    }
  })

  it('두 겹이 한 덩어리로 움직인다 — 겹마다 따로 놀지 않는다 (§7.1)', () => {
    mount()

    const lump = screen.getByTestId('alive-artwork')
    expect(lump).toContainElement(screen.getByTestId('scratch-alive-marks'))
    expect(lump).toContainElement(screen.getByTestId('scratch-alive-outline'))
    expect(screen.getByTestId('alive-motion')).toContainElement(lump)
  })

  it('이름표는 무대에 남는다 — 작품과 함께 움직이지 않는다 (§6.4)', () => {
    mount()

    const name = screen.getByTestId('scratch-name')
    expect(name).toHaveTextContent('고양이')
    expect(screen.getByTestId('alive-artwork')).not.toContainElement(name)
    expect(screen.getByTestId('play-stage')).toContainElement(name)
  })

  it('뱃지와 탭 반응과 문을 그대로 계승한다 (§7.1)', () => {
    mount()

    expect(screen.getByTestId('alive-badge')).toHaveTextContent('살아났다!')
    expect(screen.getByTestId('alive-backdrop')).toHaveAttribute('data-backdrop', 'grass')

    fireEvent.pointerDown(screen.getByTestId('alive-stage'))
    expect(screen.getByTestId('alive-answer')).toHaveClass('play-alive-react-walk')

    tick(ARRIVING_MS)
    expect(screen.getByTestId('draw-again')).toHaveTextContent('또 그리기')
  })
})

describe('ScratchAliveBoard — 다음 종이가 저절로 온다 (§7.2)', () => {
  it('최소 감상 20초 전에는 절대 넘어가지 않는다', () => {
    const onNextPaper = vi.fn()
    mount({ onNextPaper })

    tick(MIN_WATCH_MS - 1)
    expect(onNextPaper).not.toHaveBeenCalled()

    tick(1)
    expect(onNextPaper).toHaveBeenCalledTimes(1)
  })

  it('놀고 있는 아이에게서는 오지 않는다 — 탭이 시계를 되감는다 (§7.2 · 13·14행)', () => {
    const onNextPaper = vi.fn()
    mount({ onNextPaper })

    tick(MIN_WATCH_MS - 1_000)
    fireEvent.pointerDown(screen.getByTestId('alive-stage'))

    /* 최소 감상 20초는 지났지만 조용한 8초가 아직이다. */
    tick(1_000)
    expect(onNextPaper).not.toHaveBeenCalled()

    tick(QUIET_MS - 1_000 - 1)
    expect(onNextPaper).not.toHaveBeenCalled()

    /* 마지막 탭으로부터 8초 — 그제야 다음 종이가 온다. */
    tick(1)
    expect(onNextPaper).toHaveBeenCalledTimes(1)
  })

  it('계속 놀면 영원히 오지 않는다 — 화면을 빼앗기는 경로가 없다', () => {
    const onNextPaper = vi.fn()
    mount({ onNextPaper })

    for (let i = 0; i < 20; i += 1) {
      tick(QUIET_MS - 500)
      fireEvent.pointerDown(screen.getByTestId('alive-stage'))
    }

    expect(onNextPaper).not.toHaveBeenCalled()
  })

  it('커버 아래에서는 두 시계가 함께 멈춘다 (§9.4)', () => {
    const onNextPaper = vi.fn()
    const { rerender } = render(
      <LocaleProvider>
        <ScratchAliveBoard
          artwork={artwork}
          motion="walk"
          paused
          onDrawAgain={() => undefined}
          onNextPaper={onNextPaper}
        />
      </LocaleProvider>,
    )

    tick(10 * MIN_WATCH_MS)
    expect(onNextPaper).not.toHaveBeenCalled()

    rerender(
      <LocaleProvider>
        <ScratchAliveBoard
          artwork={artwork}
          motion="walk"
          paused={false}
          onDrawAgain={() => undefined}
          onNextPaper={onNextPaper}
        />
      </LocaleProvider>,
    )
    tick(MIN_WATCH_MS)

    expect(onNextPaper).toHaveBeenCalledTimes(1)
  })

  it('「또 그리기」로 나간 뒤에는 시계가 다시 부르지 않는다', () => {
    const onDrawAgain = vi.fn()
    const onNextPaper = vi.fn()
    mount({ onDrawAgain, onNextPaper })
    tick(ARRIVING_MS)

    fireEvent.click(screen.getByTestId('draw-again'))
    tick(10 * MIN_WATCH_MS)

    expect(onDrawAgain).toHaveBeenCalledTimes(1)
    expect(onNextPaper).not.toHaveBeenCalled()
  })

  it('다음 종이는 한 번만 부른다', () => {
    const onNextPaper = vi.fn()
    mount({ onNextPaper })

    tick(10 * MIN_WATCH_MS)

    expect(onNextPaper).toHaveBeenCalledTimes(1)
  })
})
