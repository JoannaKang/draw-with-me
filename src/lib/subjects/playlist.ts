import { THEMES, type ThemeSlug } from './themes'
import { visibleVariations } from './variations'

/**
 * 재생 목록 — 다음 종이가 무엇인가 (scratch-loop §7.3 · 결정 052).
 *
 * 단계 1에서 아이는 한 바퀴마다 고르지 않는다 (인사이트 6). 세션 첫 종이만 아이가
 * 정하고 그다음부터는 **저절로 온다** — 무엇이 오는지를 정하는 것이 이 줄이다.
 *
 * 규칙은 일곱이고 전부 여기 있다:
 *
 *   R1 원소는 (테마, 변주) 쌍. 각 테마에서 그 세션의 노출 변주(plain + 3장)를 쓴다
 *   R2 **무작위 금지** — 세션 카운터(`rotation`) 기반 결정적 순열
 *   R3 같은 테마가 연속하지 않는다 (두 장 연속 공룡은 "고장난 반복"으로 보인다)
 *   R4 아이가 S1에서 고른 것이 1번 (`first`)
 *   R5 보호자가 「고르는 판」에서 고른 것이 다음 1번, 나머지 순서는 보존 (`first`)
 *   R6 끝나면 처음으로 돈다 (`paperAt`) — 끝을 만들지 않는다
 *   R7 한 세션 안에서 고정 — 이 모듈은 시계도 저장소도 읽지 않는다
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

/** 그냥 카드 — 변주 없이 테마 자신 (session-setup §6.7 P4). */
export const PLAIN_CARD = 'plain'

/** 한 테마가 한 세션에 내놓는 장 수 — plain + 노출 변주 3 (결정 025). */
export const PAPERS_PER_THEME = 4

/** 이 세션의 테마 순서 — 회전만큼 돌린 판 순서 (결정 025와 같은 성질의 결정적 순열). */
function themeOrder(rotation: number): readonly ThemeSlug[] {
  const count = THEMES.length
  const start = ((Math.trunc(rotation) % count) + count) % count
  return Array.from({ length: count }, (_, i) => THEMES[(start + i) % count]!.slug)
}

/** 이 세션에 이 테마가 내놓는 네 장 — 판에 서 있는 카드 그대로다 (R1). */
function cardsOf(theme: ThemeSlug, rotation: number): readonly string[] {
  return [PLAIN_CARD, ...visibleVariations(theme, rotation).map((one) => one.slug)]
}

/**
 * 이 세션의 줄 (R1~R3).
 *
 * **인터리브로 만든다**: 한 바퀴에 여덟 테마를 한 장씩 돌고, 그것을 네 바퀴 돈다.
 * 그러면 같은 테마 사이에 언제나 일곱 장이 끼므로 R3이 구성으로 지켜지고, 마지막
 * 장(넷째 바퀴의 끝 테마)과 첫 장(첫째 바퀴의 첫 테마)도 서로 다르다 — 줄이 돌아도
 * 같은 테마가 붙지 않는다 (R6).
 */
export function sessionPlaylist(rotation: number): readonly PaperChoice[] {
  const themes = themeOrder(rotation)
  const list: PaperChoice[] = []

  for (let round = 0; round < PAPERS_PER_THEME; round += 1) {
    for (const theme of themes) {
      const cards = cardsOf(theme, rotation)
      list.push({ theme, variationKey: cards[round % cards.length]! })
    }
  }

  return list
}

const same = (one: PaperChoice, other: PaperChoice) =>
  one.theme === other.theme && one.variationKey === other.variationKey

/**
 * 고른 것을 맨 앞으로 (R4 · R5).
 *
 * 줄에서 뽑아 앞에 놓고 나머지는 순서 그대로다. 줄에 없는 카드(그 세션에 노출되지
 * 않은 변주, 또는 아직 없는 자유 입력 생성물)여도 **앞에 선다** — 아이가 가리킨 것을
 * 못 찾았다고 없던 일로 만들지 않는다 (CLAUDE.md 규칙 4).
 *
 * 앞으로 당기면 R3이 한 자리에서 깨질 수 있다(당긴 것과 그다음이 같은 테마). 그때는
 * 다른 테마가 먼저 오도록 뒷줄을 **최소한으로** 미룬다 — 순서 보존(R5)과 연속 금지(R3)
 * 중 어느 쪽도 버리지 않는 자리다.
 */
export function first(
  list: readonly PaperChoice[],
  theme: ThemeSlug,
  variationKey: string,
): readonly PaperChoice[] {
  const wanted: PaperChoice = { theme, variationKey }
  const rest = list.filter((one) => !same(one, wanted))

  return [wanted, ...interleave(rest, theme)]
}

/**
 * 같은 테마가 붙지 않게 훑어 내려간다 (R3).
 *
 * 앞에 놓인 테마와 다른 것 중 **가장 이른 것**을 골라 나가므로, 고칠 자리가 없으면
 * 결과는 들어온 순서 그대로다 (R5). 남은 것이 전부 같은 테마인 끝자락에서는 순서를
 * 지킨다 — 억지로 섞느니 줄을 그대로 두는 편이 아이에게 예측 가능하다.
 */
function interleave(list: readonly PaperChoice[], after: ThemeSlug): readonly PaperChoice[] {
  const pool = [...list]
  const out: PaperChoice[] = []
  let previous = after

  while (pool.length > 0) {
    const index = pool.findIndex((one) => one.theme !== previous)
    const taken = pool.splice(index < 0 ? 0 : index, 1)[0]!
    out.push(taken)
    previous = taken.theme
  }

  return out
}

/**
 * 줄의 n번째 종이 — 끝나면 처음으로 돈다 (R6).
 *
 * 15분 세션은 3~8장이라 앞부분만 쓰이지만, 끝을 만들지 않는 것이 규칙이다: 마지막
 * 종이 뒤에 아무것도 오지 않으면 그것이 막다른 길이다 (PRD 4.2).
 */
export function paperAt(list: readonly PaperChoice[], index: number): PaperChoice {
  if (list.length === 0) {
    /* 있을 수 없는 자리 — 그래도 빈 종이 대신 첫 테마를 내어 준다 (무실패). */
    return { theme: THEMES[0]!.slug, variationKey: PLAIN_CARD }
  }

  const at = ((Math.trunc(index) % list.length) + list.length) % list.length
  return list[at]!
}
