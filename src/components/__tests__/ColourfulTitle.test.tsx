import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ColourfulTitle } from '../ColourfulTitle'

function letterSpans(container: HTMLElement) {
  return [...container.querySelectorAll('span > span')]
}

describe('ColourfulTitle', () => {
  it('gives every Hangul letter its own colour class, cycling through four', () => {
    const { container } = render(<ColourfulTitle text="그려봐" />)
    const classes = letterSpans(container).map((span) => span.className)

    expect(classes).toEqual(['text-point-red', 'text-anchor', 'text-point-blue'])
  })

  it('cycles past four letters and skips spaces in the English title', () => {
    const { container } = render(<ColourfulTitle text="Draw With Me" />)
    const spans = letterSpans(container)

    expect(spans.map((span) => span.textContent).join('')).toBe('Draw With Me')
    expect(spans.filter((span) => span.textContent === ' ').every((span) => span.className === ''))
      .toBe(true)
    // Fifth coloured letter wraps back to the first colour.
    const coloured = spans.filter((span) => span.className !== '')
    expect(coloured[4]?.className).toBe('text-point-red')
  })

  it('keeps the whole title readable as one string for assistive tech', () => {
    render(<ColourfulTitle text="그려봐" />)

    expect(screen.getByRole('heading', { name: '그려봐' })).toBeInTheDocument()
  })
})
