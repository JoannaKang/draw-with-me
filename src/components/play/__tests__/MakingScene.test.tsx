import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MAKING_MS, MakingScene } from '../MakingScene'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'

function mountScene(onReveal: () => void, paused = false) {
  return render(
    <LocaleProvider>
      <MakingScene paused={paused} onReveal={onReveal} />
    </LocaleProvider>,
  )
}

/** 시간이 흐른다 — 화면이 다시 그려지는 것까지 한 덩어리로. */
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

describe('MakingScene — 1.2초의 첫 박자 (play-loop §3.2)', () => {
  it('공개는 1.2초 전에 오지 않는다', () => {
    const onReveal = vi.fn()
    mountScene(onReveal)

    tick(MAKING_MS - 1)

    expect(onReveal).not.toHaveBeenCalled()
  })

  it('1.2초에 딱 한 번 공개한다', () => {
    const onReveal = vi.fn()
    mountScene(onReveal)

    tick(MAKING_MS)
    expect(onReveal).toHaveBeenCalledTimes(1)

    // 더 기다린다고 두 번째 공개가 오지는 않는다 — 나가는 길은 하나다.
    tick(MAKING_MS * 3)
    expect(onReveal).toHaveBeenCalledTimes(1)
  })

  it('크레용이 종이 위에 있고, 문구는 한 자도 없다 (D-41)', () => {
    mountScene(() => undefined)

    expect(screen.getByTestId('making-crayon')).toBeInTheDocument()
    // S2-A는 무문구다. `prompt.making`은 SX 라운드의 S2-B 몫이다.
    expect(screen.getByTestId('making-scene').textContent).toBe('')
  })
})

describe('MakingScene — 탭 (play-loop §3.4)', () => {
  it('반짝이지만 시간을 줄이지는 않는다', () => {
    const onReveal = vi.fn()
    mountScene(onReveal)

    fireEvent.pointerDown(screen.getByTestId('making-scene'))

    expect(screen.getByTestId('making-tap-sparkle')).toBeInTheDocument()
    expect(onReveal).not.toHaveBeenCalled()

    tick(MAKING_MS - 1)
    expect(onReveal).not.toHaveBeenCalled()

    tick(1)
    expect(onReveal).toHaveBeenCalledTimes(1)
  })

  it('연타에도 건너뛰는 길이 없다', () => {
    const onReveal = vi.fn()
    mountScene(onReveal)
    const scene = screen.getByTestId('making-scene')

    for (let count = 0; count < 5; count += 1) {
      fireEvent.pointerDown(scene)
      tick(50)
    }

    expect(onReveal).not.toHaveBeenCalled()

    tick(MAKING_MS - 250)
    expect(onReveal).toHaveBeenCalledTimes(1)
  })
})

describe('MakingScene — 일시정지 (play-loop §8.2 / D-60)', () => {
  it('연출과 시계가 함께 멈추고, 재개하면 이어진다', () => {
    const onReveal = vi.fn()
    const { rerender } = mountScene(onReveal)

    tick(500)

    rerender(
      <LocaleProvider>
        <MakingScene paused onReveal={onReveal} />
      </LocaleProvider>,
    )

    // 커버 아래에서는 아무리 오래 있어도 도안이 만들어지지 않는다.
    tick(30 * MAKING_MS)
    expect(onReveal).not.toHaveBeenCalled()
    expect(screen.getByTestId('making-scene').className).toMatch(/play-paused/)

    rerender(
      <LocaleProvider>
        <MakingScene paused={false} onReveal={onReveal} />
      </LocaleProvider>,
    )

    // 남은 것은 0.7초다 — 처음부터가 아니라 멈춘 지점부터.
    tick(MAKING_MS - 500 - 1)
    expect(onReveal).not.toHaveBeenCalled()

    tick(1)
    expect(onReveal).toHaveBeenCalledTimes(1)
  })

  it('정지 중의 탭도 아무것도 진행시키지 않는다', () => {
    const onReveal = vi.fn()
    mountScene(onReveal, true)

    fireEvent.pointerDown(screen.getByTestId('making-scene'))
    tick(10 * MAKING_MS)

    expect(onReveal).not.toHaveBeenCalled()
  })
})
