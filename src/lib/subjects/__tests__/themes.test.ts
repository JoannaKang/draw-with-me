import { describe, expect, it } from 'vitest'

import { MOTION_PRESETS, THEMES } from '../themes'

describe('THEMES', () => {
  it('holds the themes in catalogue order — 새 테마는 끝에 붙는다', () => {
    // flows §6.4의 여덟 뒤로 코끼리가 아홉 번째, 로켓이 열 번째. 판의 배치가 아니라
    // 카탈로그의 순서다 (§8.5) — 어느 블록에 서는지는 `categories.ts`가 정한다.
    expect(THEMES.map((theme) => theme.slug)).toEqual([
      'dinosaur',
      'cat',
      'dog',
      'fish',
      'car',
      'butterfly',
      'apple',
      'flower',
      'elephant',
      'rocket',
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
      'walk',
      'fly',
    ])
  })

  it('covers all five presets, and invents no sixth', () => {
    // The point of the eight (flows §6.4, theme-variations §4): the animation
    // engine never has to build a preset the theme set does not exercise.
    const used = [...new Set(THEMES.map((theme) => theme.motion))].sort()

    expect(used).toEqual([...MOTION_PRESETS].sort())
  })
})
