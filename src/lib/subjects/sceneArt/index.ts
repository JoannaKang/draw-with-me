/**
 * 장면 선화 자산 — 단계 1 「긁기」가 종이 위에 놓는 것 (scene-reveal §6).
 *
 * 조회는 `sceneArtOf(theme, variationKey)` 하나뿐이고, 없으면 `null`이 곧 자산 게이트다.
 * 계약과 렌더 규약은 `scene.ts`의 머리 주석에 있다.
 */
export {
  SCENE_WIDTHS,
  hasScene,
  sceneArtOf,
  type SceneArt,
  type SceneDot,
  type SceneElement,
  type SceneLayerName,
  type SceneStroke,
} from './scene'
export { SCENES } from './scenes'
