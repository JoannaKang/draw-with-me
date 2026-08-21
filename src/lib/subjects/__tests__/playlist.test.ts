import { describe, expect, it } from 'vitest'

import { PAPERS_PER_THEME, first, paperAt, sessionPlaylist } from '../playlist'
import { THEMES, type ThemeSlug } from '../themes'
import { visibleVariations } from '../variations'

/**
 * 재생 목록 (scratch-loop §7.3 R1~R7).
 *
 * 세션이 시작될 때 한 번 정해지고 그 세션 내내 그대로인 (테마, 변주) 줄이다. 아이는
 * 이 줄을 보지 못한다 — 다음 종이가 저절로 오는 것이 전부이고, 무엇이 오는지는 여기서
 * **결정적으로** 정해진다 (R2: 무작위 금지).
 */

const themeOf = (index: number) => THEMES[index]!.slug

/** 이웃한 두 장이 같은 테마인 자리 (R3). 순환도 이웃이다 (R6). */
function repeats(list: readonly { theme: ThemeSlug }[], cyclic = false): number {
  let found = 0
  for (let i = 1; i < list.length; i += 1) {
    if (list[i]!.theme === list[i - 1]!.theme) found += 1
  }
  if (cyclic && list.length > 1 && list[0]!.theme === list[list.length - 1]!.theme) found += 1
  return found
}

const asKeys = (list: readonly { theme: ThemeSlug; variationKey: string }[]) =>
  list.map((one) => `${one.theme}/${one.variationKey}`)

describe('sessionPlaylist — 세션이 시작될 때 정해진다 (§7.3 R1 · R2 · R7)', () => {
  it('같은 회전은 언제나 같은 줄이다 — 무작위가 아니다 (R2)', () => {
    expect(asKeys(sessionPlaylist(3))).toEqual(asKeys(sessionPlaylist(3)))
    expect(asKeys(sessionPlaylist(0))).toEqual(asKeys(sessionPlaylist(0)))
  })

  it('회전이 돌면 줄도 돈다 — 매 세션 같은 순서로 시작하지 않는다', () => {
    expect(asKeys(sessionPlaylist(0))).not.toEqual(asKeys(sessionPlaylist(1)))
  })

  it('여덟 테마 × 그 세션의 네 장이 빠짐없이 한 번씩 들어간다 (R1)', () => {
    const list = sessionPlaylist(2)

    expect(list).toHaveLength(THEMES.length * PAPERS_PER_THEME)
    expect(new Set(asKeys(list)).size).toBe(list.length)

    for (const theme of THEMES) {
      const cards = list.filter((one) => one.theme === theme.slug).map((one) => one.variationKey)
      expect(cards.toSorted()).toEqual(
        ['plain', ...visibleVariations(theme.slug, 2).map((one) => one.slug)].toSorted(),
      )
    }
  })

  it('같은 테마가 잇달아 오지 않는다 — 끝에서 처음으로 돌 때도 (R3 · R6)', () => {
    for (const rotation of [0, 1, 2, 3, 7, 11]) {
      expect(repeats(sessionPlaylist(rotation), true)).toBe(0)
    }
  })
})

describe('first — 고른 것이 다음 1번이다 (§7.3 R4 · R5)', () => {
  it('아이가 고른 카드가 맨 앞으로 온다', () => {
    const list = sessionPlaylist(0)
    const wanted = list[9]!

    const pulled = first(list, wanted.theme, wanted.variationKey)

    expect(pulled[0]).toEqual(wanted)
    expect(pulled).toHaveLength(list.length)
    expect(new Set(asKeys(pulled))).toEqual(new Set(asKeys(list)))
  })

  it('나머지 순서는 보존된다 — 앞으로 당긴 한 장만 자리를 옮긴다 (R5)', () => {
    const list = sessionPlaylist(0)
    const wanted = list[5]!

    const pulled = first(list, wanted.theme, wanted.variationKey)

    const rest = asKeys(list).filter((key) => key !== asKeys([wanted])[0])
    expect(asKeys(pulled).slice(1)).toEqual(rest)
  })

  it('당기고 나서도 같은 테마가 잇달아 오지 않는다 (R3)', () => {
    const list = sessionPlaylist(1)

    for (const one of list) {
      expect(repeats(first(list, one.theme, one.variationKey))).toBe(0)
    }
  })

  it('줄에 없는 카드도 맨 앞에 선다 — 아이의 선택은 무시되지 않는다', () => {
    const list = sessionPlaylist(0)

    const pulled = first(list, themeOf(0), '그런 변주는 없다')

    expect(pulled[0]).toEqual({ theme: themeOf(0), variationKey: '그런 변주는 없다' })
    expect(pulled).toHaveLength(list.length + 1)
  })

  it('맨 앞의 것을 다시 고르면 줄이 그대로다', () => {
    const list = sessionPlaylist(4)

    expect(first(list, list[0]!.theme, list[0]!.variationKey)).toEqual(list)
  })
})

describe('paperAt — 끝나면 처음으로 돈다 (§7.3 R6)', () => {
  it('줄의 길이를 넘어가면 앞으로 돌아온다', () => {
    const list = sessionPlaylist(0)

    expect(paperAt(list, list.length)).toEqual(list[0])
    expect(paperAt(list, list.length + 3)).toEqual(list[3])
  })

  it('빈 줄에도 종이 한 장은 내어 준다 — 막다른 길을 만들지 않는다', () => {
    expect(paperAt([], 0)).toEqual({ theme: themeOf(0), variationKey: 'plain' })
  })
})
