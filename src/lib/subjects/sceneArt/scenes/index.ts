import type { SceneArt } from '../scene'
import { BRACHIOSAURUS_VOLCANO } from './brachiosaurusVolcano'
import { CAT_GARDEN } from './catGarden'
import { CAR_TOWN } from './carTown'
import { FLOWER_RAINBOW } from './flowerRainbow'
import { FISH_REEF } from './fishReef'
import { ROCKET_SPACE } from './rocketSpace'

/**
 * 장면 선화 여섯 — 카테고리 하나에 한 장씩 (scene-reveal §6 · §11).
 *
 * **여섯 카테고리 전부가 한 장씩 갖는다**는 것이 이 첫 묶음의 기준이었다. 한 카테고리에
 * 두 장을 넣는 대신 여섯을 고르게 채운 이유는 S1a 판이 카테고리 판이기 때문이다 —
 * 아이가 고른 칸에 장면이 없으면 그 칸이 판에서 사라진다 (결정 059의 자산 게이트).
 *
 * 순서는 카탈로그 순서 그대로다 (`CATEGORY_SLUGS`): 공룡 · 동물 · 탈것 · 자연 · 바다 · 우주.
 */
export const SCENES: readonly SceneArt[] = [
  BRACHIOSAURUS_VOLCANO,
  CAT_GARDEN,
  CAR_TOWN,
  FLOWER_RAINBOW,
  FISH_REEF,
  ROCKET_SPACE,
]
