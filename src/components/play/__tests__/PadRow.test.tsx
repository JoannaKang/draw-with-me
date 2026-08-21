import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PadRow } from '../PadRow'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { DEFAULT_PAD, PAD_COLOURS, type PadColour } from '@/lib/paint/palette'

/**
 * 색 패드 여섯 (scratch-loop §5.3 · §5.4 · 결정 052).
 *
 * 상태는 부모가 든다 — 이 줄은 무엇이 집혀 있는지 보여 주고, 찍힌 것을 알린다.
 */
function mount(picked: PadColour = DEFAULT_PAD) {
  const onPick = vi.fn()
  const view = render(
    <LocaleProvider>
      <PadRow picked={picked} onPick={onPick} />
    </LocaleProvider>,
  )
  return { onPick, view }
}

const pad = (colour: PadColour) => screen.getByTestId(`pad-${colour}`)
const name = () => screen.getByTestId('pad-colour-name').textContent

beforeEach(() => {
  localeStore.reset()
  localeStore.set('ko')
})

describe('PadRow', () => {
  it('lays out the rainbow six, in order, and no more', () => {
    mount()

    const laid = Array.from(screen.getByTestId('pad-row').querySelectorAll('button'))
    expect(laid.map((button) => button.getAttribute('data-colour'))).toEqual([
      'red',
      'orange',
      'yellow',
      'green',
      'blue',
      'purple',
    ])
    expect(PAD_COLOURS).toHaveLength(6)
  })

  it('starts with red already picked up (§5.3 기본 선택)', () => {
    mount()

    expect(pad('red')).toHaveAttribute('aria-pressed', 'true')
    for (const colour of PAD_COLOURS.filter((one) => one !== 'red')) {
      expect(pad(colour)).toHaveAttribute('aria-pressed', 'false')
    }
    expect(name()).toBe('빨강 · Red')
  })

  it('picks up a pad on pointerdown — not on the click that may never come (§3.1 규칙 1)', () => {
    const { onPick } = mount()

    fireEvent.click(pad('purple'), { detail: 1 })
    expect(onPick).not.toHaveBeenCalled()

    fireEvent.pointerDown(pad('purple'))
    expect(onPick).toHaveBeenCalledWith('purple')
  })

  it('answers a finger and a mouse exactly as it answers the pen (§3.1 규칙 2)', () => {
    const { onPick } = mount()

    fireEvent.pointerDown(pad('green'), { pointerType: 'touch' })
    fireEvent.pointerDown(pad('blue'), { pointerType: 'mouse' })

    expect(onPick).toHaveBeenNthCalledWith(1, 'green')
    expect(onPick).toHaveBeenNthCalledWith(2, 'blue')
  })

  it('still opens to the keyboard, and does not fire twice for one press', () => {
    const { onPick } = mount()

    // 펜·손가락의 click은 pointerdown 뒤에 따라오는 것이라 접힌다 (detail ≥ 1).
    fireEvent.pointerDown(pad('yellow'))
    fireEvent.click(pad('yellow'), { detail: 1 })
    expect(onPick).toHaveBeenCalledTimes(1)

    // 키보드가 낸 click에는 포인터가 없다 (detail 0) — 그 길은 열려 있어야 한다.
    fireEvent.click(pad('orange'), { detail: 0 })
    expect(onPick).toHaveBeenNthCalledWith(2, 'orange')
  })

  it('takes the last of a flurry of taps, with nothing said about the others (§5.6 3행)', () => {
    const { onPick, view } = mount()

    fireEvent.pointerDown(pad('green'))
    fireEvent.pointerDown(pad('blue'))
    fireEvent.pointerDown(pad('purple'))

    expect(onPick).toHaveBeenCalledTimes(3)
    expect(onPick).toHaveBeenLastCalledWith('purple')

    view.rerender(
      <LocaleProvider>
        <PadRow picked="purple" onPick={onPick} />
      </LocaleProvider>,
    )
    expect(pad('purple')).toHaveAttribute('aria-pressed', 'true')
    expect(pad('green')).toHaveAttribute('aria-pressed', 'false')
  })

  it('renames the one line above the row when the pad in hand changes', () => {
    const { view } = mount()
    expect(name()).toBe('빨강 · Red')

    view.rerender(
      <LocaleProvider>
        <PadRow picked="purple" onPick={() => undefined} />
      </LocaleProvider>,
    )
    expect(name()).toBe('보라 · Purple')
  })

  it('says the name in both languages, the guardian language first', () => {
    localeStore.set('en-GB')
    mount('yellow')

    expect(name()).toBe('Yellow · 노랑')
  })
})
