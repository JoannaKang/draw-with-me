import { describe, expect, it } from 'vitest'

import { MOTION_PRESETS, THEMES } from '../themes'

describe('THEMES', () => {
  it('holds the eight themes in the order the board lays them out', () => {
    // flows §6.4, read left to right, top row then bottom.
    expect(THEMES.map((theme) => theme.slug)).toEqual([
      'dinosaur',
      'cat',
      'dog',
      'fish',
      'car',
      'butterfly',
      'apple',
      'flower',
    ])
  })

  it('gives every theme its come-to-life motion', () => {
    expect(THEMES.map((theme) => theme.motion)).toEqual([
      'run',
      'walk',
      'walk',
      'swim',
      'run',
      'fly',
      'bounce',
      'bounce',
    ])
  })

  it('covers all five presets, and invents no sixth', () => {
    // The point of the eight (flows §6.4, theme-variations §4): the animation
    // engine never has to build a preset the theme set does not exercise.
    const used = [...new Set(THEMES.map((theme) => theme.motion))].sort()

    expect(used).toEqual([...MOTION_PRESETS].sort())
  })
})
