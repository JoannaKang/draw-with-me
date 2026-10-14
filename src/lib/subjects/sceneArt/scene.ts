/**
 * 장면 선화의 자산 계약 (scene-reveal §6 · 단계 1 「긁기」).
 *
 * 단계 1이 한 장의 종이에서 요구하는 것은 **잉크 한 색의 선화 한 장**이다 — 주인공 하나와
 * 그 뒤·앞의 배경 요소 넷에서 아홉. 채움 면이 없고 색이 없다 (§6.1 L6 · §6.7 Q1):
 * **색은 전부 아이가 긁으면서 공급한다.** 그래서 이 계약에 팔레트가 없고, 있는 것은
 * 좌표와 굵기뿐이다.
 *
 * **주인공 아트는 장면이 들지 않는다** (§6.6). `silhouetteArt/`의 도안이 그대로
 * 주인공이 되고, 이 자산은 그 도안을 무대 어디에 얼마만큼으로 놓을지(`hero`)와 그
 * 둘레에 무엇이 서는지(`background`)만 적는다 — 한 소재에 그림이 둘 생기지 않는다.
 * 결정 076으로 공룡 넷이, 동물 라운드에서 고양이·강아지·코끼리·물고기가 그 자리의 도안
 * 자체를 장면 주인공 규칙(scene-hero-art)으로 다시 그렸다(같은 자리 교체 — 그 도안들의
 * 채움 종이는 존재하지 않는다).
 *
 * ---
 *
 * **주인공 렌더 규약** (시안의 `heroGroup()` 그대로 · §6.3 N16):
 *
 *   1. `silhouetteArtOf(theme, variationKey)`로 도안을 집는다.
 *   2. `translate(hero.tx, hero.ty) scale(hero.scale)` 안에 그린다.
 *   3. 경계(`outlines[0]`)는 굵기 `SCENE_WIDTHS.heroEdge / hero.scale` (자산 로컬 단위).
 *   4. 정체성 획(`outlines[1..]`)과 `hero.extraStrokes`는 `heroDetail / hero.scale`.
 *   5. `fills`(결정 076의 눈·콧구멍)와 `dots`·`hero.extraDots`는 **자산이 적은 크기
 *      그대로** 그린다 — 변환이 함께 배율을 먹이므로 화면에서는 `r × scale`이 된다.
 *      순서는 획 → 채움 → 점이고, 채움은 짝수-홀수다(반사광 구멍).
 *
 * 나누는 이유는 하나다: 변환이 굵기에도 걸리므로, 나눠 두지 않으면 축소한 주인공의 선이
 * 함께 가늘어져 배경과 위계가 뒤집힌다.
 *
 * **배경 렌더 규약**: `background`의 좌표는 **무대 좌표 그대로**다(변환 없음, §6.1 L4).
 * `near`가 아닌 레이어는 주인공 형상에서 끊긴다 (§6.3 N17) — 주인공 안으로 배경 선이
 * 이어지면 아이의 색이 나뉘어 보인다.
 */

import type { ThemeSlug } from '../themes'
import { SCENES } from './scenes'

export { SCENE_WIDTHS } from './widths'

/**
 * 깊이 레이어 (§6.1) — `hero`는 여기 없다. 주인공은 목록의 한 원소가 아니라 `hero`
 * 필드 자신이고, 그래야 "주인공은 정확히 하나"(L2)가 타입으로 지켜진다.
 *
 * 순서는 고정이다 (L1): ground → far → mid → **hero** → near.
 */
export type SceneLayerName = 'ground' | 'far' | 'mid' | 'near'

/**
 * 선 하나. 굵기는 **무대 단위**이고 `SCENE_WIDTHS`의 값 가운데 하나여야 한다 (N16).
 *
 * 자산이 제 굵기를 적어 두는 이유는, 같은 레이어 안에서도 굵기가 갈릴 자리가 언젠가
 * 생기기 때문이다(지평선은 `ground`이면서 중경 굵기다). 값 자체는 계약 테스트가
 * `SCENE_WIDTHS`에 대고 잰다.
 */
export type SceneStroke = {
  readonly d: string
  readonly width: number
}

/** 채운 점 — 무대 좌표(배경)이거나 자산 로컬 좌표(`hero.extraDots`)의 원. */
export type SceneDot = {
  readonly cx: number
  readonly cy: number
  readonly r: number
}

/**
 * 배경 요소 하나 — 산 하나, 구름 한 무리, 야자수 한 그루.
 *
 * **반복 무리는 한 원소다** (N6의 셈법 · N7의 상한 3). 구름 셋은 `SceneElement` 셋이
 * 아니라 획 여섯을 든 원소 하나이고, 몇 낱개인지는 `name` 끝의 `×N`이 적는다.
 */
export type SceneElement = {
  /**
   * 주석·검증용 식별자. **화면에 나오지 않는다** — 배경 요소의 이름은 화면이 부르지
   * 않고 보호자가 입으로 부른다 (§5.4). 그래서 i18n을 거치지 않는다.
   *
   * 끝에 `×3`처럼 적으면 그 요소가 낱개 셋짜리 반복 무리라는 뜻이고, N7(한 종류에 셋)이
   * 그 수를 읽는다. 표기가 없으면 낱개 하나다.
   */
  readonly name: string
  readonly layer: SceneLayerName
  readonly strokes: readonly SceneStroke[]
}

/** 종이 한 장의 선화 전부 (§6). */
export type SceneArt = {
  /** 주인공 도안 — 이름표·살아나기·판정 C가 전부 이 (테마, 변주키)를 본다. */
  readonly theme: ThemeSlug
  /**
   * 주인공 도안의 변주키 — 테마 자신의 도안이면 `'plain'`, 공룡 종 장면이면 종 슬러그
   * (`'stegosaurus'` 등 · 결정 076).
   */
  readonly variationKey: string
  readonly hero: {
    readonly scale: number
    readonly tx: number
    readonly ty: number
    /** 장면에서만 얹는 추가 획 — 좌표는 **자산 로컬**이다 (변환 안쪽). */
    readonly extraStrokes?: readonly SceneStroke[]
    /** 장면에서만 찍는 점 — 좌표도 반지름도 **자산 로컬**이다. */
    readonly extraDots?: readonly SceneDot[]
  }
  readonly background: readonly SceneElement[]
}

const key = (theme: ThemeSlug, variationKey: string) => `${theme}/${variationKey}`

const BY_DESIGN = new Map(
  SCENES.map((scene) => [key(scene.theme, scene.variationKey), scene] as const),
)

/**
 * 도안 → 장면 선화 — 없으면 `null`.
 *
 * **`null`이 곧 자산 게이트다** (§11 · 결정 059의 방식 그대로). 실루엣 쪽의
 * `silhouetteArtOf`가 모르는 도안에 테마 실루엣으로 답하는 것과 갈라지는 자리인데,
 * 이유가 있다: 실루엣은 열 도안 전부에 있으니 폴백이 곧 답이지만, 장면은 몇 장뿐이라
 * 폴백을 두면 **다른 소재의 장면**이 아이 앞에 온다. 없는 것은 없다고 답하고, 목록이
 * 그 종이를 부르지 않게 하는 편이 맞다.
 */
export function sceneArtOf(theme: ThemeSlug, variationKey?: string | null): SceneArt | null {
  const wanted = variationKey === null || variationKey === undefined ? 'plain' : variationKey

  return BY_DESIGN.get(key(theme, wanted)) ?? null
}

/** 이 도안에 장면이 있는가 — 단계 1 재생 목록의 게이트가 물을 질문이다. */
export function hasScene(theme: ThemeSlug, variationKey?: string | null): boolean {
  return sceneArtOf(theme, variationKey) !== null
}
