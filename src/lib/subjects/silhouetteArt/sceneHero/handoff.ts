import type { SilhouetteArt } from '../../silhouette'

/**
 * 장면 주인공 선화의 데이터 파일 — ui 핸드오프 JSON의 모양 그대로 (결정 076).
 *
 * **이 폴더의 `*.json`은 ui가 낸 데이터 파일을 손대지 않고 넣은 것이다.** 좌표·획은 제작
 * 스크립트가 그은 것이고(부위 불리언 · 합집합 실루엣 · E5 간격 보정), 여기서 다시 그리지
 * 않는다. 데이터가 고쳐지면 **JSON 파일 하나를 바꿔 넣는 것으로 끝나도록** 자산 파일
 * (`../dinosaur.ts` 등)은 이 함수로 읽기만 한다.
 *
 * 읽는 필드는 넷이다: `silhouette`(판정 실루엣 — 부위 합집합, D4), `outlines`([0]은
 * 판정 실루엣과 같은 궤적, 그 뒤로 부위 경계와 표면 표식), `fillsProposal`(눈·콧구멍의
 * 채운 경로), `outlineRoles`(획마다의 역할 — `minorOutlines`를 뽑는 데만 쓴다). 나머지
 * (`bbox` · `dotsFallback` 등)는 제작 기록이라 앱이 쓰지 않는다 — 특히 `dotsFallback`은
 * `fills` 승인 전의 원형 대체안이라 읽지 않는다.
 */
export type HeroArtData = {
  readonly silhouette: string
  readonly outlines: readonly string[]
  readonly outlineRoles?: readonly string[]
  readonly fillsProposal: readonly { readonly d: string }[]
}

/** 표면 표식의 역할 머리 — `mark:<부위>`. */
const MARK = 'mark:'

/** 다리 부위의 머리 — `mark:leg-near-hind` 등. 다리의 표식은 발가락 고리뿐이다. */
const LEG_PART = 'leg-'

/**
 * 종을 지는 몸통 표식(반점·줄무늬)의 부위 — 작아도 생략하지 않는다. 공룡 데이터는 `torso`,
 * 동물 데이터는 `body`라 부른다.
 */
const TORSO_PARTS: ReadonlySet<string> = new Set(['torso', 'body'])

/**
 * **작은 렌더에서 생략할 획의 역할 규칙** — 발가락·손가락 고리 (`minorOutlines`).
 *
 * 데이터 파일의 역할 문자열에는 "발가락"·"손가락"이라는 이름이 따로 없다 — 자산들의 역할은
 * `boundary` · `part-edge:<부위>` · `mark:<부위>`뿐이다. 그래서 규칙을 부위와 모양으로 적는다:
 *
 *   ① **`mark:leg-*`** — 다리의 표식. 세 지상종에서 이 역할의 획은 전부 발가락 고리이고,
 *      코끼리에서는 발톱 여덟이다 (먼 다리의 고리는 겹침으로 잘려 열린 획일 수 있어 닫힘은
 *      묻지 않는다).
 *   ② **다리·몸통이 아닌 부위의 닫힌 `mark:`** — 프테라노돈의 손가락(`mark:wing-upper`)과
 *      발가락(`mark:head-body`). 같은 부위의 열린 표식(날개 버팀선 · 입선)은 들지 않는다.
 *
 * 몸통 반점(`mark:torso` · 동물은 `mark:body`)은 닫힌 고리라도 종 식별자라 들지 않는다(B4 반점 수). 부위 경계
 * (`part-edge:*`)와 외곽(`boundary`)은 표식이 아니라 형상이다.
 */
export function isMinorRole(role: string, outline: string): boolean {
  if (!role.startsWith(MARK)) return false

  const part = role.slice(MARK.length)
  if (part.startsWith(LEG_PART)) return true
  if (TORSO_PARTS.has(part)) return false

  return outline.trim().endsWith('Z')
}

export function heroArtOf(theme: SilhouetteArt['theme'], data: HeroArtData): SilhouetteArt {
  const roles = data.outlineRoles

  return {
    theme,
    silhouette: data.silhouette,
    outlines: data.outlines,
    fills: data.fillsProposal.map((fill) => fill.d),
    ...(roles === undefined
      ? {}
      : {
          /* 경계([0])는 역할이 무엇이든 넣지 않는다 — 형상이 사라지면 그림이 없다. */
          minorOutlines: data.outlines.flatMap((outline, index) =>
            index > 0 && isMinorRole(roles[index] ?? '', outline) ? [index] : [],
          ),
        }),
  }
}
