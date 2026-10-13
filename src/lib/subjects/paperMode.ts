import { hasScene, type SceneArt } from './sceneArt'
import type { ThemeSlug } from './themes'

/**
 * 종이 한 장에서 손이 하는 일 — 긁기인가 칠하기인가 (scene-reveal §11 단계 4).
 *
 * **재생 목록도 카테고리 판도 도안 판도 바뀌지 않는다** (§2.5 · 결정 058~060). 바뀌는
 * 것은 종이 한 장의 내용물이고, 그것을 정하는 것은 **장면 자산이 있는가** 하나다:
 * 있으면 덮인 종이가 내려와 긁히고, 없으면 빈 종이가 내려와 칠해진다.
 *
 * 그래서 지금 공룡 블록은 넉 장 전부 긁기이고(결정 076 — 종 셋도 장면이 있다), 다른 블록은
 * 첫 장(대표 도안)만 긁기이고 그 뒤의 도안은 채움 루프로 이어진다 — 두 모드가 **같은 흐름
 * 안에서 종이 단위로** 갈린다. 장면이 늘면 이 함수를
 * 고치지 않고 자산만 늘어난다 (결정 059의 게이트 방식 그대로).
 *
 * 던지지 않는다: 모르는 도안은 장면이 없는 도안이고, 장면이 없으면 칠하는 종이다.
 */
export type PaperMode = 'scene' | 'silhouette'

export function paperModeOf(theme: ThemeSlug, variationKey?: string | null): PaperMode {
  return hasScene(theme, variationKey) ? 'scene' : 'silhouette'
}

/**
 * 장면 하나의 이름 — 레코드에 남는 값 (§2.3 신설 필드 `sceneSlug`).
 *
 * 장면 자산은 좌표를 잔뜩 든 객체라 서랍에 통째로 담지 않는다. 담기는 것은 다시 조회할
 * 수 있는 이름 하나이고, 그 이름은 `sceneArtOf`가 쓰는 열쇠와 같은 모양이다.
 */
export function sceneSlugOf(scene: SceneArt): string {
  return `${scene.theme}/${scene.variationKey}`
}
