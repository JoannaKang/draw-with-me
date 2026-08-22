import { findDesign, type NameStem } from './categories'
import type { ThemeSlug } from './themes'

/**
 * 이 종이가 무엇인지, 이름을 찾아 주는 한 줄 (scratch-loop §6.4 · 결정 015 / D-11).
 *
 * 공개 순간 화면이 소재의 이름을 부른다(인사이트 2). 그 이름은 **도안이 이미 들고
 * 있는 것**이다 — 카탈로그의 모든 도안이 사전 줄기(`.name` / `.nameAlt` 쌍)를 갖고
 * 있으므로, 여기서 하는 일은 종이가 가리키는 도안을 찾는 것뿐이다 (`categories.ts`).
 *
 * **개칭 하나가 이 줄을 지난다** (결정 060): 대표 공룡 종이의 이름표는 이제 "공룡"이
 * 아니라 「브라키오사우루스」다. 그림과 이름이 정확히 일치하고(긴 목이 곧 브라키오의
 * R1 근거), 무리 이름 "공룡"은 S1a 카드가 계속 부른다 — 무리 이름은 카드가, 개체
 * 이름은 이름표가 (§8.6).
 *
 * **모르는 값에는 테마 이름으로 답한다.** 던지지 않는다: 이름이 없는 종이는 아이 앞에서
 * 빈 이름표가 되고, 그것이 이 놀이가 만들지 않는 실패 상태다 (CLAUDE.md 규칙 4).
 */

export type { NameStem }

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
  return findDesign(theme, variationKey)?.key ?? `subject.${theme}`
}
