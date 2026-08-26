import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ARRIVAL_MS, PaperArrival } from '../PaperArrival'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'

/**
 * S2 종이 오기 — 단계 1 (scratch-loop §4).
 *
 * 화면의 메시지는 없다: **종이가 놓이는 것이 메시지다.** 0.8초 동안 종이 한 장이 위에서
 * 내려와 무대에 앉고, 그다음은 같은 무대·같은 종이 위의 SF다 (§4.2 — 화면이 사라졌다
 * 나타나지 않는다).
 *
 * 첫 종이와 자동 다음 종이가 **같은 연출**이다 (§4.2 · §7.2): 아이가 배워야 할 문법이
 * 하나다.
 */

function mount(
  props: {
    paused?: boolean
    covered?: boolean
    under?: React.ReactNode
    onSettled?: () => void
  } = {},
) {
  return render(
    <LocaleProvider>
      <PaperArrival
        paused={props.paused}
        covered={props.covered}
        under={props.under}
        onSettled={props.onSettled ?? (() => undefined)}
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

describe('PaperArrival — 종이가 내려앉는다 (§4.2)', () => {
  it('0.8초 뒤에 종이가 앉는다 — 딱 한 번', () => {
    const onSettled = vi.fn()
    mount({ onSettled })

    expect(screen.getByTestId('paper-arrival')).toBeInTheDocument()
    expect(onSettled).not.toHaveBeenCalled()

    tick(ARRIVAL_MS)
    tick(ARRIVAL_MS)

    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('무대는 같은 자리 같은 크기다 — 종이가 화면 사이에서 흔들리지 않는다 (§9.2)', () => {
    mount()

    expect(screen.getByTestId('play-stage')).toBeInTheDocument()
    expect(screen.getByTestId('play-tool-strip')).toBeInTheDocument()
  })

  it('아무 말도 하지 않는다 — 종이가 놓이는 것이 메시지다 (§2.7 · §12.2)', () => {
    mount()

    expect(screen.getByTestId('paper-arrival').textContent).toBe('')
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
})

describe('PaperArrival — 탭은 무상태다 (§4.3 · §3.3)', () => {
  it('두드리면 반짝이지만 도착을 앞당기지 않는다', () => {
    const onSettled = vi.fn()
    mount({ onSettled })

    fireEvent.pointerDown(screen.getByTestId('paper-arrival'), { clientX: 40, clientY: 30 })

    expect(screen.getByTestId('arrival-tap-sparkle')).toBeInTheDocument()
    expect(onSettled).not.toHaveBeenCalled()

    tick(ARRIVAL_MS - 1)
    expect(onSettled).not.toHaveBeenCalled()
  })

  it('연타에도 매번 다시 튄다 — 번호가 곧 반짝이의 정체성이다', () => {
    mount()
    const paper = screen.getByTestId('paper-arrival')

    fireEvent.pointerDown(paper, { clientX: 10, clientY: 10 })
    const first = screen.getByTestId('arrival-tap-sparkle')

    fireEvent.pointerDown(paper, { clientX: 90, clientY: 90 })

    expect(screen.getByTestId('arrival-tap-sparkle')).not.toBe(first)
  })
})

describe('PaperArrival — 정지 (§9.4)', () => {
  it('커버 아래에서는 도착 시계가 함께 멈춘다', () => {
    const onSettled = vi.fn()
    const { rerender } = mount({ paused: true, onSettled })

    tick(10 * ARRIVAL_MS)
    expect(onSettled).not.toHaveBeenCalled()

    rerender(
      <LocaleProvider>
        <PaperArrival paused={false} onSettled={onSettled} />
      </LocaleProvider>,
    )
    tick(ARRIVAL_MS)

    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('멈췄던 만큼만 늦어진다 — 되감지 않는다', () => {
    const onSettled = vi.fn()
    const { rerender } = mount({ onSettled })

    tick(ARRIVAL_MS / 2)
    rerender(
      <LocaleProvider>
        <PaperArrival paused onSettled={onSettled} />
      </LocaleProvider>,
    )
    tick(10 * ARRIVAL_MS)
    rerender(
      <LocaleProvider>
        <PaperArrival paused={false} onSettled={onSettled} />
      </LocaleProvider>,
    )

    tick(ARRIVAL_MS / 2)

    expect(onSettled).toHaveBeenCalledTimes(1)
  })
})

describe('PaperArrival — 앞 그림은 아래로 들어간다 (§7.2 전환 연출)', () => {
  it('앞 종이가 새 종이 아래에 그대로 있다 — 걸어 나가지 않는다', () => {
    mount({ under: <p data-testid="leaving">앞 그림</p> })

    const stage = screen.getByTestId('play-stage')
    const leaving = screen.getByTestId('leaving')

    expect(stage).toContainElement(leaving)
    /* 새 종이가 위다: 앞 그림이 뒤에 오면 덮는 것이 아니라 얹히는 것이 된다. */
    expect(
      leaving.compareDocumentPosition(screen.getByTestId('paper-arrival')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('첫 종이에는 아래에 아무것도 없다', () => {
    mount()

    expect(screen.queryByTestId('leaving')).toBeNull()
  })
})

/**
 * 긁는 종이는 **덮인 채로** 내려온다 (scene-reveal §9 S2 행 · §2.4).
 *
 * 연출도 시계도 그대로이고, 내려오는 종이의 면이 덮개 잉크일 뿐이다. 크림 종이가
 * 내려앉은 뒤 덮개가 따로 나타나면 0.8초 경계에서 종이가 한 번 갈아 끼워지는 것으로
 * 보이고, 그러면 아이가 긁을 물건이 어디서 왔는지 알 수 없다.
 */
describe('PaperArrival — 덮인 종이 (scene-reveal §9)', () => {
  it('긁는 종이는 덮개 면으로 내려온다', () => {
    mount({ covered: true })

    expect(screen.getByTestId('paper-arrival').className).toMatch(/play-paper-arrival-covered/)
  })

  it('칠하는 종이는 크림 그대로다 — 현행 연출이 한 줄도 바뀌지 않는다', () => {
    mount()

    const sheet = screen.getByTestId('paper-arrival')
    expect(sheet.className).toMatch(/play-paper-arrival/)
    expect(sheet.className).not.toMatch(/play-paper-arrival-covered/)
  })
})
