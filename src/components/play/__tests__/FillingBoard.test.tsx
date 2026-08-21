import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { FillingBoard } from '../FillingBoard'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import type { FillProgress } from '@/lib/fill/coverage'
import { crayonVar } from '@/lib/paint/palette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * SF 한 화면 (scratch-loop §5.1).
 *
 * 무대에는 빈 종이가, 도구 띠에는 패드 여섯과 이름 한 줄이 있다. 그것이 전부다 —
 * 문구도, 진행 표시도, 공개도 (공개는 다음 단계).
 */
function mount(props: { paused?: boolean; onProgress?: (p: FillProgress) => void } = {}) {
  render(
    <LocaleProvider>
      <FillingBoard {...props} />
    </LocaleProvider>,
  )

  const surface = screen.getByTestId('fill-surface')
  surface.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: STAGE_VIEWBOX.width,
      bottom: STAGE_VIEWBOX.height,
      width: STAGE_VIEWBOX.width,
      height: STAGE_VIEWBOX.height,
      toJSON: () => ({}),
    }) as DOMRect

  return surface
}

const at = (x: number, y: number) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: x,
  clientY: y,
})

const marks = () => Array.from(screen.getByTestId('fill-marks').querySelectorAll('path'))

beforeEach(() => {
  localeStore.reset()
  localeStore.set('ko')
})

describe('FillingBoard', () => {
  it('puts a blank sheet on the stage and the six pads in the tool strip', () => {
    mount()

    expect(screen.getByTestId('play-stage')).toBeInTheDocument()
    expect(screen.getByTestId('fill-surface')).toBeInTheDocument()
    expect(screen.getByTestId('pad-row').querySelectorAll('button')).toHaveLength(6)
    expect(screen.getByTestId('pad-colour-name')).toHaveTextContent('빨강 · Red')
    expect(marks()).toHaveLength(0)
  })

  it('paints in the pad that is in hand, and in the one picked up next', () => {
    const surface = mount()

    fireEvent.pointerDown(surface, at(300, 300))
    fireEvent.pointerMove(surface, at(400, 300))
    fireEvent.pointerUp(surface, at(400, 300))

    fireEvent.pointerDown(screen.getByTestId('pad-purple'))
    expect(screen.getByTestId('pad-colour-name')).toHaveTextContent('보라 · Purple')

    fireEvent.pointerDown(surface, at(700, 700))
    fireEvent.pointerMove(surface, at(800, 700))

    expect(marks().map((path) => path.getAttribute('stroke'))).toEqual([
      crayonVar('red'),
      crayonVar('purple'),
    ])
  })

  it('tallies what has been covered, without showing any of it', () => {
    const onProgress = vi.fn<(p: FillProgress) => void>()
    const surface = mount({ onProgress })

    fireEvent.pointerDown(surface, at(200, 200))
    fireEvent.pointerMove(surface, at(600, 200))

    expect(onProgress).toHaveBeenCalled()
    const latest = onProgress.mock.lastCall?.[0]
    expect(latest?.overall).toBeGreaterThan(0)
    expect(latest?.overall).toBeLessThan(1)
    expect(latest?.inside).toBeGreaterThan(0)

    // 화면에는 그 수를 비추는 것이 하나도 없다 (§6.1 마지막 항 · §5.5).
    expect(screen.queryByTestId('fill-progress')).toBeNull()
  })

  it('keeps the tally rising as the paper fills, and never counts a place twice', () => {
    const onProgress = vi.fn<(p: FillProgress) => void>()
    const surface = mount({ onProgress })

    fireEvent.pointerDown(surface, at(200, 200))
    fireEvent.pointerMove(surface, at(600, 200))
    const first = onProgress.mock.lastCall?.[0].overall ?? 0

    fireEvent.pointerMove(surface, at(200, 200))
    const back = onProgress.mock.lastCall?.[0].overall ?? 0
    expect(back).toBe(first)

    fireEvent.pointerMove(surface, at(200, 600))
    expect(onProgress.mock.lastCall?.[0].overall ?? 0).toBeGreaterThan(first)
  })

  it('stands still under the pause cover (§9.4)', () => {
    const { container } = render(
      <LocaleProvider>
        <FillingBoard paused />
      </LocaleProvider>,
    )

    expect(container.querySelector('.play-paused')).not.toBeNull()
  })
})
