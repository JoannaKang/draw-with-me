import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { StartArrow } from '../StartArrow'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'
import { samplePath } from '@/lib/tracing/centreline'

function renderArrow(visible: boolean) {
  return render(
    <LocaleProvider>
      <StartArrow art={DINOSAUR_TRACING} visible={visible} />
    </LocaleProvider>,
  )
}

/** 앵커 획의 첫 샘플 — 화살표가 가리켜야 하는 단 하나의 자리 (play-loop §5.4). */
const anchorStart = samplePath(
  DINOSAUR_TRACING.strokes[DINOSAUR_TRACING.anchor].d,
)[0]

beforeEach(() => {
  localeStore.reset()
  localeStore.set('ko')
})

describe('StartArrow', () => {
  it('is not on the paper once the child has started (§5.4 사라짐)', () => {
    renderArrow(false)

    expect(screen.queryByTestId('start-arrow')).not.toBeInTheDocument()
    expect(screen.queryByText('여기부터!')).not.toBeInTheDocument()
  })

  it('marks the start of the anchor stroke, and nowhere else', () => {
    renderArrow(true)

    expect(screen.getByTestId('start-arrow-mark')).toHaveAttribute(
      'transform',
      `translate(${anchorStart.x} ${anchorStart.y})`,
    )
  })

  it('carries the one message of the screen', () => {
    renderArrow(true)

    expect(screen.getByText('여기부터!')).toBeInTheDocument()
  })

  it('is a drawing rather than a control — nothing to press, nothing to catch', () => {
    renderArrow(true)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByTestId('start-arrow')).toHaveClass('pointer-events-none')
  })

  it('keeps its words on the paper even when the stroke starts at the edge', () => {
    // The dinosaur's anchor starts near the left edge, so the arrow's tail wants
    // to sit off the stage; it has to be brought back in rather than clipped.
    renderArrow(true)

    const label = screen.getByText('여기부터!')
    const x = Number(label.getAttribute('x')) + Number(anchorStart.x)
    const y = Number(label.getAttribute('y')) + Number(anchorStart.y)

    expect(x).toBeGreaterThan(0)
    expect(x).toBeLessThan(STAGE_VIEWBOX.width)
    expect(y).toBeGreaterThan(0)
    expect(y).toBeLessThan(STAGE_VIEWBOX.height)
  })
})
