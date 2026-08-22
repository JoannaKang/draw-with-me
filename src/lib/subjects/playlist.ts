import {
  CATEGORIES,
  PLAIN_CARD,
  categoryOfTheme,
  findDesign,
  type Category,
  type CategorySlug,
  type Design,
} from './categories'
import { hasOwnSilhouette } from './silhouette'
import { THEMES, type ThemeSlug } from './themes'

/**
 * 재생 목록 — 다음 종이가 무엇인가 (scratch-loop §7.3 · 결정 059).
 *
 * 단계 1에서 아이는 한 바퀴마다 고르지 않는다 (인사이트 6). 세션 첫 종이만 아이가
 * 정하고 그다음부터는 **저절로 온다** — 무엇이 오는지를 정하는 것이 이 줄이다.
 *
 * **줄은 카테고리 블록을 이어붙여 만든다.** 원안(테마를 연속하지 않게 인터리브)은
 * 오너 실기기 관찰로 뒤집혔다 — 아이는 공룡 다음에 다른 공룡을 기대했고, 2세에게
 * 반복은 고장이 아니라 학습 기제다 (결정 058). 금지되는 것은 같은 테마의 연속이
 * 아니라 **같은 도안의 연속**이다.
 *
 * 규칙 여덟이고 전부 여기 있다:
 *
 *   R1' 원소는 (카테고리, 도안) 쌍. 목록은 **블록을 이어붙여** 만든다
 *   R2  **무작위 금지** — 세션 카운터(`rotation`) 기반 결정적 순열. 카테고리 순서와
 *       블록 안 도안 창 **둘 다**
 *   R3' **같은 도안이 연속하지 않는다** — 블록 구성으로 지켜지므로 사후 보정이 없다
 *   R4' 아이가 S1에서 고른 도안이 1번이고 **그 블록이 1번 블록** (`first`)
 *   R5' 보호자가 「고르는 판」에서 고른 것이 **다음 블록의 머리**, 진행 중이던 블록의
 *       잔여는 그 뒤로 순서를 지킨 채 밀린다 (`nextBlock`)
 *   R6' 끝나면 처음으로 돈다 (`paperAt`) — 순환 단위는 블록이다
 *   R7  한 세션 안에서 고정 — 이 모듈은 시계도 저장소도 읽지 않는다
 *   R8  블록의 첫 장은 그 카테고리의 **대표 도안**
 *
 * 우선순위는 **R4'·R5' > R8 > R3'** — 아이나 보호자가 가리킨 것은 대표보다 먼저 오고,
 * 도안이 하나뿐인 극단에서는 R6'(끝을 만들지 않는다)이 R3'보다 앞선다.
 *
 * 순수 함수뿐이라 세션이 시작될 때 한 번 불리고, 그 결과를 화면이 든다 (`ScratchFlow`).
 * 회전 값을 읽는 자리는 `rotation.ts` 하나이고 여기가 아니다 — 같은 회전에 같은 줄이
 * 나오는 것이 이 모듈의 전부다.
 */

/** 한 종이 = 무엇을 그리는 종이인가. `variationKey`는 S1의 카드 id와 같은 값이다. */
export type PaperChoice = {
  readonly theme: ThemeSlug
  readonly variationKey: string
}

/** 그 세션에 한 카테고리가 내놓는 도안의 줄 (§7.3 "블록"). */
export type Block = {
  readonly category: CategorySlug
  readonly papers: readonly PaperChoice[]
}

/** 이 세션의 줄 — 블록을 이어붙인 것. */
export type Playlist = readonly Block[]

/** 한 블록의 최대 길이 = 대표 1 + 회전 창 3 (§8.4 회전 표). */
export const BLOCK_LENGTH = 4

const mod = (value: number, size: number) =>
  size <= 0 ? 0 : ((Math.trunc(value) % size) + size) % size

const paperOf = (design: Design): PaperChoice => ({
  theme: design.theme,
  variationKey: design.variationKey,
})

const same = (one: PaperChoice, other: PaperChoice) =>
  one.theme === other.theme && one.variationKey === other.variationKey

/**
 * 이 세션에 이 카테고리가 내놓는 블록 (R8 · R2 · 자산 게이트).
 *
 * 대표는 **고정**이고(R8), 나머지는 풀에서 **연속 3장**을 회전만큼 밀어 고른다 —
 * 한 세션 안에서 같은 카테고리를 다시 열면 완전히 같은 넉 장이 같은 순서로 나온다
 * (결정 025의 약속 그대로).
 *
 * 자산 게이트를 통과하지 못한 도안은 여기서 빠지므로 블록이 그만큼 짧아진다. 대표까지
 * 없는 카테고리(우주)는 **빈 블록**이 되고, 빈 블록은 줄에 오르지 않는다 — 판에도
 * 목록에도 없는 칸을 만들지 않는다는 §8.5의 규칙이 여기서 지켜진다.
 */
export function categoryBlock(category: Category, rotation: number): Block {
  const lead =
    category.lead !== null && hasOwnSilhouette(category.lead.theme, category.lead.variationKey)
      ? category.lead
      : null

  const pool = category.pool.filter((design) =>
    hasOwnSilhouette(design.theme, design.variationKey),
  )

  const room = BLOCK_LENGTH - (lead === null ? 0 : 1)
  const count = Math.min(room, pool.length)
  const start = mod(rotation, pool.length)
  const window = Array.from(
    { length: count },
    (_, i) => pool[(start + i) % pool.length]!,
  )

  const designs = lead === null ? window : [lead, ...window]

  return { category: category.slug, papers: designs.map(paperOf) }
}

/**
 * 이 세션의 줄 (R1' · R2 · R7).
 *
 * 블록을 만들고, 빈 것을 떨어뜨리고, 남은 것을 회전만큼 돌려 이어붙인다. 실사용에서
 * 카테고리 다양성은 **세션 사이**에서 오므로(한 세션이 한두 블록만 쓴다) 카테고리
 * 순서의 회전이 이 체계의 실질적 다양성 장치다 (§8.4).
 *
 * **R3'은 구성으로 지켜진다**: 블록 안은 서로 다른 도안이고, 블록 경계와 순환 경계는
 * 서로 다른 카테고리라 같은 도안일 수 없다 — 사후 보정이 필요 없다.
 */
export function sessionPlaylist(rotation: number): Playlist {
  const blocks = CATEGORIES.map((category) => categoryBlock(category, rotation)).filter(
    (block) => block.papers.length > 0,
  )

  const start = mod(rotation, blocks.length)

  return Array.from({ length: blocks.length }, (_, i) => blocks[(start + i) % blocks.length]!)
}

/** 줄을 종이 한 장씩 펼쳐 본 것 — 블록 구조는 목록의 것이지 종이의 것이 아니다. */
export function papers(list: Playlist): readonly PaperChoice[] {
  return list.flatMap((block) => block.papers)
}

/**
 * 줄의 n번째 종이 — 끝나면 처음으로 돈다 (R6').
 *
 * 15분 세션은 3~8장이라 앞부분만 쓰이지만, 끝을 만들지 않는 것이 규칙이다: 마지막
 * 종이 뒤에 아무것도 오지 않으면 그것이 막다른 길이다 (PRD 4.2).
 */
export function paperAt(list: Playlist, index: number): PaperChoice {
  const flat = papers(list)
  if (flat.length === 0) {
    /* 있을 수 없는 자리 — 그래도 빈 종이 대신 첫 테마를 내어 준다 (무실패). */
    return { theme: THEMES[0]!.slug, variationKey: PLAIN_CARD }
  }

  return flat[mod(index, flat.length)]!
}

/**
 * 고른 카드가 가리키는, **줄 안에 실제로 있는** 종이 (§7.3 자산 게이트).
 *
 * 소품 변주 카드는 아직 자기 실루엣이 없어 줄에 없다. 그때 고른 것을 억지로 앞에
 * 세우면 그림이 보증하지 못하는 이름이 이름표에 선다 — 그래서 **조용히 내려앉는다.**
 * 거절도, 흔들림도, 「없어요」도 없다 (CLAUDE.md 규칙 4).
 *
 * 내려앉는 자리는 둘이고 순서가 있다:
 *
 *   ① **같은 테마의 plain 도안** — 아이가 가리킨 것은 강아지이지 동물 무리가 아니다.
 *      "공 물고 오는 강아지"에서 지킬 수 있는 것은 강아지이고, 그 종이가 그대로 온다.
 *   ② 그것도 줄에 없으면 **그 카테고리의 대표** — 묶음까지는 지킨다.
 *
 * 어느 쪽이든 블록은 그대로 1번 블록이 되므로(R4'·R5') 아이가 가리킨 묶음이 통째로
 * 이어서 온다.
 */
function resolve(list: Playlist, theme: ThemeSlug, variationKey: string): PaperChoice {
  const flat = papers(list)
  const has = (wanted: PaperChoice) => flat.some((paper) => same(paper, wanted))

  const design = findDesign(theme, variationKey)
  if (design !== null && has(paperOf(design))) return paperOf(design)

  const plain: PaperChoice = { theme, variationKey: PLAIN_CARD }
  if (has(plain)) return plain

  const category = categoryOfTheme(theme)
  return list.find((block) => block.category === category)?.papers[0] ?? paperAt(list, 0)
}

/** 진행 중인 블록이 어디인가 — 아직 한 장도 안 펼쳤으면 없다. */
function locate(list: Playlist, played: number): { block: number; offset: number } | null {
  const total = papers(list).length
  if (played < 0 || total === 0) return null

  let left = mod(played, total)
  for (let index = 0; index < list.length; index += 1) {
    const size = list[index]!.papers.length
    if (left < size) return { block: index, offset: left }
    left -= size
  }

  return null
}

/** 잔여가 먼저 오도록 블록을 돌린다 — 이미 펼친 장은 그 뒤로 (R5'). */
function rolled(block: Block, offset: number): Block {
  return {
    category: block.category,
    papers: [...block.papers.slice(offset + 1), ...block.papers.slice(0, offset + 1)],
  }
}

/**
 * 고른 것을 앞으로 (R4' · R5' 공통 몸통).
 *
 * `played`가 있으면 그 자리가 진행 중인 블록이고, 그 블록의 잔여가 고른 블록 **뒤로**
 * 순서를 지킨 채 밀린다. 없으면 세션의 첫 확정이라 밀릴 것도 없다.
 *
 * 어느 쪽이든 **한 장도 잃지 않는다** — 밀린 종이는 잃은 것이 아니라 차례를 기다리는
 * 종이다 (§13 16행).
 */
function pull(
  list: Playlist,
  theme: ThemeSlug,
  variationKey: string,
  played: number | null,
): Playlist {
  if (list.length === 0) return list

  const wanted = resolve(list, theme, variationKey)
  const chosen = list.findIndex((block) => block.papers.some((paper) => same(paper, wanted)))
  if (chosen < 0) return list

  const at = played === null ? null : locate(list, played)
  const source = at !== null && at.block === chosen ? rolled(list[chosen]!, at.offset) : list[chosen]!

  const head: Block = {
    category: source.category,
    papers: [wanted, ...source.papers.filter((paper) => !same(paper, wanted))],
  }

  const tail: Block[] = []
  if (at !== null && at.block !== chosen) tail.push(rolled(list[at.block]!, at.offset))

  const skip = new Set(at === null ? [chosen] : [chosen, at.block])
  const from = at?.block ?? chosen
  for (let step = 1; step <= list.length; step += 1) {
    const index = (from + step) % list.length
    if (skip.has(index)) continue
    tail.push(list[index]!)
  }

  return [head, ...tail]
}

/**
 * 아이가 S1에서 고른 도안이 1번, **그 카테고리 블록이 1번 블록** (R4').
 *
 * 블록 안 나머지는 순서를 지킨 채 그 뒤에 서고, 다른 블록의 순서도 보존된다 — 아이가
 * S1b에서 **본 네 장이 그대로 이어서 온다.** 고르지 않은 카드는 사라진 것이 아니라
 * 차례를 기다린다 (§8.4).
 */
export function first(
  list: Playlist,
  theme: ThemeSlug,
  variationKey: string,
): Playlist {
  return pull(list, theme, variationKey, null)
}

/**
 * 보호자가 「고르는 판」에서 고른 것이 **다음 블록의 머리** (R5').
 *
 * `played`는 지금까지 펼친 종이의 자리다(0부터). 그 종이가 속한 블록의 잔여가 새 블록
 * 뒤로 순서를 보존한 채 밀린다 — 보호자의 개입은 "지금 이걸로 바꿔 줘"이지 "앞의 것을
 * 없애 줘"가 아니다. 아직 한 장도 안 펼쳤으면 `first`와 같은 답이다.
 */
export function nextBlock(
  list: Playlist,
  played: number,
  theme: ThemeSlug,
  variationKey: string,
): Playlist {
  return pull(list, theme, variationKey, played)
}
