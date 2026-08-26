import { describe, expect, it } from 'vitest'

import { CATEGORIES, PLAIN_CARD, categoryOfTheme, designsOf } from '../categories'
import {
  BLOCK_LENGTH,
  first,
  nextBlock,
  paperAt,
  papers,
  sessionPlaylist,
  type Playlist,
} from '../playlist'
import { hasOwnSilhouette } from '../silhouette'

/**
 * 재생 목록 — 카테고리 블록 이어붙임 (scratch-loop §7.3 R1'~R8 · 결정 059).
 *
 * 세션이 시작될 때 한 번 정해지고 그 세션 내내 그대로인 (카테고리, 도안) 줄이다. 아이는
 * 이 줄을 보지 못한다 — 다음 종이가 저절로 오는 것이 전부이고, 무엇이 오는지는 여기서
 * **결정적으로** 정해진다 (R2: 무작위 금지).
 */

const keys = (list: Playlist) =>
  papers(list).map((one) => `${one.theme}/${one.variationKey}`)

/** 이웃한 두 장이 같은 도안인 자리 (R3'). 순환도 이웃이다 (R6'). */
function repeats(list: Playlist): number {
  const flat = keys(list)
  let found = 0

  for (let i = 1; i < flat.length; i += 1) {
    if (flat[i] === flat[i - 1]) found += 1
  }
  if (flat.length > 1 && flat[0] === flat[flat.length - 1]) found += 1

  return found
}

const ROTATIONS = [0, 1, 2, 3, 7, 11]

describe('sessionPlaylist — 블록을 이어붙인 줄 (§7.3 R1\' · R2 · R7)', () => {
  it('같은 회전은 언제나 같은 줄이다 — 무작위가 아니다 (R2 · R7)', () => {
    expect(keys(sessionPlaylist(3))).toEqual(keys(sessionPlaylist(3)))
    expect(keys(sessionPlaylist(0))).toEqual(keys(sessionPlaylist(0)))
  })

  it('회전이 돌면 줄도 돈다 — 매 세션 같은 순서로 시작하지 않는다', () => {
    expect(keys(sessionPlaylist(0))).not.toEqual(keys(sessionPlaylist(1)))
  })

  it('회전 0은 §7.3의 예시 그대로 — 동물 블록만 코끼리로 한 장 길다', () => {
    expect(keys(sessionPlaylist(0))).toEqual([
      'dinosaur/plain',
      'dinosaur/stegosaurus',
      'dinosaur/pteranodon',
      'dinosaur/triceratops',
      'cat/plain',
      'dog/plain',
      'elephant/plain',
      'car/plain',
      'flower/plain',
      'butterfly/plain',
      'apple/plain',
      'fish/plain',
      /* 우주 블록이 로켓 한 장으로 줄 끝에 붙는다 (장면 스크래치 1단계). */
      'rocket/plain',
    ])
  })

  it('회전 1은 카테고리 순서와 블록 안 창이 함께 돈다 (§8.4 회전 표)', () => {
    expect(keys(sessionPlaylist(1))).toEqual([
      'cat/plain',
      /* 동물 풀도 회전한다 — 대표(고양이) 뒤로 코끼리가 강아지보다 먼저 선다. */
      'elephant/plain',
      'dog/plain',
      'car/plain',
      'flower/plain',
      'apple/plain',
      'butterfly/plain',
      'fish/plain',
      'rocket/plain',
      'dinosaur/plain',
      'dinosaur/pteranodon',
      'dinosaur/triceratops',
      'dinosaur/stegosaurus',
    ])
  })

  it('한 블록의 종이는 전부 한 카테고리의 것이다 (R1\')', () => {
    for (const rotation of ROTATIONS) {
      for (const block of sessionPlaylist(rotation)) {
        for (const paper of block.papers) {
          expect(categoryOfTheme(paper.theme)).toBe(block.category)
        }
      }
    }
  })

  it('블록의 첫 장은 그 카테고리의 대표 도안이다 (R8)', () => {
    for (const rotation of ROTATIONS) {
      for (const block of sessionPlaylist(rotation)) {
        const lead = CATEGORIES.find((one) => one.slug === block.category)!.lead!
        expect(block.papers[0]).toEqual({
          theme: lead.theme,
          variationKey: lead.variationKey,
        })
      }
    }
  })

  it('블록은 넉 장을 넘지 않는다 — 자산이 얇으면 그만큼 짧다 (§8.4)', () => {
    for (const rotation of ROTATIONS) {
      for (const block of sessionPlaylist(rotation)) {
        expect(block.papers.length).toBeGreaterThan(0)
        expect(block.papers.length).toBeLessThanOrEqual(BLOCK_LENGTH)
      }
    }
  })

  it('같은 도안이 잇달아 오지 않는다 — 끝에서 처음으로 돌 때도 (R3\' · R6\')', () => {
    for (const rotation of ROTATIONS) {
      expect(repeats(sessionPlaylist(rotation))).toBe(0)
    }
  })

  it('한 줄에 같은 도안이 두 번 들어가지 않는다', () => {
    for (const rotation of ROTATIONS) {
      const flat = keys(sessionPlaylist(rotation))
      expect(new Set(flat).size).toBe(flat.length)
    }
  })
})

describe('sessionPlaylist — 자산 게이트 (§7.3 · 결정 059)', () => {
  it('자기 실루엣이 있는 도안만 오른다 — 소품 변주 32종은 빠진다', () => {
    for (const rotation of ROTATIONS) {
      for (const paper of papers(sessionPlaylist(rotation))) {
        expect(hasOwnSilhouette(paper.theme, paper.variationKey)).toBe(true)
      }
    }
  })

  it('그래서 지금 도는 것은 plain 10 + 공룡 종 3 = 열세 장이다', () => {
    for (const rotation of ROTATIONS) {
      expect(papers(sessionPlaylist(rotation))).toHaveLength(13)
    }
  })

  /**
   * **우주 블록이 섰다** — 로켓이 대표로 오면서 여섯 칸이 다 돈다 (장면 스크래치 1단계).
   *
   * 풀이 비어 있어도 블록은 한 장 길이로 선다: 게이트가 지우는 것은 자산 없는 **도안**
   * 이지 카테고리가 아니고, 대표 한 장이면 그 묶음은 이미 놀 수 있다.
   */
  it('여섯 카테고리가 전부 줄에 선다 (§8.5)', () => {
    for (const rotation of ROTATIONS) {
      expect(sessionPlaylist(rotation).map((one) => one.category)).toContain('space')
      expect(sessionPlaylist(rotation)).toHaveLength(6)
    }
  })

  it('게이트에 걸린 도안도 카탈로그에는 이름으로 남는다 — 삭제가 아니다', () => {
    const catalogue = CATEGORIES.flatMap((one) => designsOf(one))

    expect(catalogue.some((one) => one.variationKey === 'football')).toBe(true)
    expect(
      catalogue.filter((one) => hasOwnSilhouette(one.theme, one.variationKey)),
    ).toHaveLength(13)
  })
})

describe("first — 아이가 고른 도안이 1번, 그 블록이 1번 블록 (§7.3 R4')", () => {
  it('고른 도안이 첫 장이 되고 그 블록이 맨 앞에 선다', () => {
    const list = sessionPlaylist(1)

    const pulled = first(list, 'dinosaur', 'triceratops')

    expect(pulled[0]!.category).toBe('dinosaur')
    expect(papers(pulled)[0]).toEqual({ theme: 'dinosaur', variationKey: 'triceratops' })
  })

  it('블록 안 잔여 순서가 보존된다 — 뽑아 올린 한 장만 자리를 옮긴다', () => {
    const list = sessionPlaylist(1)
    const before = list.find((one) => one.category === 'dinosaur')!.papers

    const pulled = first(list, 'dinosaur', 'triceratops')

    expect(pulled[0]!.papers.slice(1)).toEqual(
      before.filter((one) => one.variationKey !== 'triceratops'),
    )
  })

  it('다른 블록의 순서도 보존된다 (R4\' 마지막 줄)', () => {
    const list = sessionPlaylist(1)

    const pulled = first(list, 'dinosaur', 'triceratops')

    expect(pulled.map((one) => one.category)).toEqual([
      'dinosaur',
      'animal',
      'vehicle',
      'nature',
      'sea',
      'space',
    ])
  })

  it('대표를 고르면 줄이 그대로다 — 회전 0의 첫 블록은 이미 공룡이다 (R8)', () => {
    const list = sessionPlaylist(0)

    expect(first(list, 'dinosaur', PLAIN_CARD)).toEqual(list)
  })

  it('한 장도 잃지 않는다', () => {
    const list = sessionPlaylist(2)

    for (const paper of papers(list)) {
      const pulled = first(list, paper.theme, paper.variationKey)
      expect(new Set(keys(pulled))).toEqual(new Set(keys(list)))
      expect(papers(pulled)).toHaveLength(13)
    }
  })

  it('당기고 나서도 같은 도안이 잇달아 오지 않는다 (R3\')', () => {
    const list = sessionPlaylist(1)

    for (const paper of papers(list)) {
      expect(repeats(first(list, paper.theme, paper.variationKey))).toBe(0)
    }
  })

  /**
   * 게이트에 걸린 카드는 **그 소재 자신**으로 내려앉는다 (§7.3 · CTO 판정).
   *
   * 아이가 가리킨 것은 강아지이지 동물 무리가 아니다 — 같은 테마의 plain 도안이
   * 줄에 있으면 그쪽이 먼저이고, 대표는 그마저 없을 때의 답이다.
   */
  it('게이트에 걸린 카드는 같은 테마의 plain 도안으로 내려앉는다 (§7.3)', () => {
    const list = sessionPlaylist(0)

    const pulled = first(list, 'dog', 'ball')

    expect(pulled[0]!.category).toBe('animal')
    expect(papers(pulled)[0]).toEqual({ theme: 'dog', variationKey: PLAIN_CARD })
    expect(papers(pulled)).toHaveLength(13)
  })

  it('그 테마가 곧 대표면 대표가 온다 — 공룡 plain은 둘이 같은 자리다', () => {
    const list = sessionPlaylist(1)

    const pulled = first(list, 'dinosaur', 'football')

    expect(pulled[0]!.category).toBe('dinosaur')
    expect(papers(pulled)[0]).toEqual({ theme: 'dinosaur', variationKey: PLAIN_CARD })
    expect(papers(pulled)).toHaveLength(13)
  })

  it('모르는 카드도 같은 답이다 — 아이의 선택이 실패가 되지 않는다', () => {
    const list = sessionPlaylist(0)

    const pulled = first(list, 'butterfly', '그런 도안은 없다')

    expect(pulled[0]!.category).toBe('nature')
    expect(papers(pulled)[0]).toEqual({ theme: 'butterfly', variationKey: PLAIN_CARD })
  })

  /**
   * 그 테마의 plain조차 줄에 없을 때만 대표로 간다.
   *
   * 지금 카탈로그에서는 일어나지 않지만(plain 여덟이 전부 게이트를 통과한다) 우주처럼
   * plain 없이 도안이 서는 카테고리가 오면 이 자리가 답한다 — 빈 종이를 내지 않는다.
   */
  it('그 테마의 plain이 줄에 없으면 카테고리 대표로 간다 (무실패)', () => {
    const list = sessionPlaylist(0).map((block) =>
      block.category === 'animal'
        ? {
            category: block.category,
            papers: block.papers.filter((paper) => paper.theme !== 'dog'),
          }
        : block,
    )

    const pulled = first(list, 'dog', 'ball')

    expect(papers(pulled)[0]).toEqual({ theme: 'cat', variationKey: PLAIN_CARD })
  })
})

describe("nextBlock — 보호자가 고른 것이 다음 블록의 머리 (§7.3 R5')", () => {
  it('고른 도안이 바로 다음 장이고, 그 블록이 통째로 앞에 선다', () => {
    const list = sessionPlaylist(0)

    const pulled = nextBlock(list, 1, 'fish', PLAIN_CARD)

    expect(pulled[0]!.category).toBe('sea')
    expect(papers(pulled)[0]).toEqual({ theme: 'fish', variationKey: PLAIN_CARD })
  })

  it('진행 중이던 블록의 잔여가 순서를 지킨 채 그 뒤로 밀린다', () => {
    const list = sessionPlaylist(0)

    /* 공룡 블록의 둘째 장(스테고)까지 왔다 — 남은 것은 프테라노돈·트리케라다. */
    const pulled = nextBlock(list, 1, 'fish', PLAIN_CARD)

    expect(keys(pulled)).toEqual([
      'fish/plain',
      'dinosaur/pteranodon',
      'dinosaur/triceratops',
      'dinosaur/plain',
      'dinosaur/stegosaurus',
      'cat/plain',
      'dog/plain',
      'elephant/plain',
      'car/plain',
      'flower/plain',
      'butterfly/plain',
      'apple/plain',
      'rocket/plain',
    ])
  })

  it('진행 중인 블록에서 고르면 한 블록으로 접힌다 — 잔여가 그 뒤다', () => {
    const list = sessionPlaylist(0)

    const pulled = nextBlock(list, 1, 'dinosaur', 'triceratops')

    expect(pulled.map((one) => one.category)).toEqual([
      'dinosaur',
      'animal',
      'vehicle',
      'nature',
      'sea',
      'space',
    ])
    expect(pulled[0]!.papers.map((one) => one.variationKey)).toEqual([
      'triceratops',
      'pteranodon',
      PLAIN_CARD,
      'stegosaurus',
    ])
  })

  it('한 장도 잃지 않는다 — 밀린 종이는 잃은 것이 아니다 (§13)', () => {
    const list = sessionPlaylist(2)

    for (let played = 0; played < 13; played += 1) {
      for (const paper of papers(list)) {
        const pulled = nextBlock(list, played, paper.theme, paper.variationKey)
        expect(new Set(keys(pulled))).toEqual(new Set(keys(list)))
        expect(papers(pulled)).toHaveLength(13)
        expect(repeats(pulled)).toBe(0)
      }
    }
  })

  it('게이트에 걸린 카드는 그 소재의 plain 도안으로 조용히 바뀐다', () => {
    const list = sessionPlaylist(0)

    expect(papers(nextBlock(list, 2, 'cat', 'hat'))[0]).toEqual({
      theme: 'cat',
      variationKey: PLAIN_CARD,
    })
    expect(papers(nextBlock(list, 2, 'dog', 'ball'))[0]).toEqual({
      theme: 'dog',
      variationKey: PLAIN_CARD,
    })
  })

  it('아직 한 장도 안 펼쳤으면 first와 같은 답이다', () => {
    const list = sessionPlaylist(3)

    expect(nextBlock(list, -1, 'fish', PLAIN_CARD)).toEqual(
      first(list, 'fish', PLAIN_CARD),
    )
  })
})

describe("paperAt — 끝나면 처음으로 돈다 (§7.3 R6')", () => {
  it('줄의 길이를 넘어가면 앞으로 돌아온다 — 순환 단위는 블록이다', () => {
    const list = sessionPlaylist(0)
    const flat = papers(list)

    expect(paperAt(list, flat.length)).toEqual(flat[0])
    expect(paperAt(list, flat.length + 3)).toEqual(flat[3])
  })

  it('빈 줄에도 종이 한 장은 내어 준다 — 막다른 길을 만들지 않는다', () => {
    expect(paperAt([], 0)).toEqual({ theme: 'dinosaur', variationKey: PLAIN_CARD })
    expect(papers([])).toEqual([])
  })
})
