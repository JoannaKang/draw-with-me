import type { ThemeSlug } from './themes'
import { VARIATIONS, type Variation } from './variations'

/**
 * 이 종이가 무엇인지, 이름을 찾아 주는 한 줄 (scratch-loop §6.4 · 결정 015 / D-11).
 *
 * 공개 순간 화면이 소재의 이름을 부른다(인사이트 2). 그 이름은 **이미 있는 키**다 —
 * 변주가 있으면 그 변주의 이름(`variation.<theme>.<slug>`), 없으면 테마 이름
 * (`subject.<theme>`). §6.4의 규격이 "신규 키 0개"라 여기서 하는 일은 고르는 것뿐이고,
 * 병기 쌍(`.name` / `.nameAlt`)은 그 줄기에 붙는다.
 *
 * **모르는 값에는 테마 이름으로 답한다.** 던지지 않는다: 이름이 없는 종이는 아이 앞에서
 * 빈 이름표가 되고, 그것이 이 놀이가 만들지 않는 실패 상태다 (CLAUDE.md 규칙 4).
 */

/** 병기 쌍이 붙는 줄기 — 사전에 실제로 있는 것만 (`MessageKey`가 그것을 강제한다). */
export type NameStem = Variation['key'] | `subject.${ThemeSlug}`

/**
 * 종이의 이름 줄기.
 *
 * `variationKey`는 두 가지 모습으로 온다 — S1이 넘기는 카드 id(변주 slug 또는 `'plain'`,
 * `PlayFlow`의 `variationKey`)와, 사전 줄기 그 자체. 둘 다 받는 이유는 이 값이 화면과
 * 레코드 사이를 오가는 동안 어느 쪽 모습이든 될 수 있기 때문이고, 어느 쪽이든 가리키는
 * 종이는 하나다.
 */
export function subjectNameStem(
  theme: ThemeSlug,
  variationKey?: string | null,
): NameStem {
  const plain: NameStem = `subject.${theme}`
  if (variationKey === null || variationKey === undefined || variationKey === 'plain') {
    return plain
  }

  const found = VARIATIONS[theme].find(
    (variation) => variation.slug === variationKey || variation.key === variationKey,
  )

  return found?.key ?? plain
}
