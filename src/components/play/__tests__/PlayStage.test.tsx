import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PlayStage } from '../PlayStage'
import { TracingGuide } from '../TracingGuide'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'

describe('PlayStage', () => {
  it('keeps the tool strip on the screen while it is empty (play-loop §2.2)', () => {
    render(<PlayStage />)

    expect(screen.getByTestId('play-neutral-band')).toBeInTheDocument()
    expect(screen.getByTestId('play-stage')).toBeInTheDocument()
    expect(screen.getByTestId('play-tool-strip')).toBeEmptyDOMElement()
  })

  it('puts its layers inside the stage, not beside it', () => {
    render(
      <PlayStage>
        <TracingGuide art={DINOSAUR_TRACING} />
      </PlayStage>,
    )

    const guide = screen.getByTestId('tracing-guide-dinosaur')
    expect(screen.getByTestId('play-stage')).toContainElement(guide)
    expect(guide.querySelectorAll('path')).toHaveLength(
      DINOSAUR_TRACING.strokes.length * 2,
    )
  })
})
