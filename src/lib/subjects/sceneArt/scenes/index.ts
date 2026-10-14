import type { SceneArt } from '../scene'
import { BRACHIOSAURUS_VOLCANO } from './brachiosaurusVolcano'
import { PTERANODON_SEASIDE } from './pteranodonSeaside'
import { STEGOSAURUS_FERNS } from './stegosaurusFerns'
import { TRICERATOPS_MEADOW } from './triceratopsMeadow'
import { CAT_GARDEN } from './catGarden'
import { DOG_YARD } from './dogYard'
import { ELEPHANT_SAVANNA } from './elephantSavanna'
import { CAR_TOWN } from './carTown'
import { FLOWER_RAINBOW } from './flowerRainbow'
import { FISH_REEF } from './fishReef'
import { ROCKET_SPACE } from './rocketSpace'

/**
 * 장면 선화 열한 장 — 카테고리마다 한 장 이상, **공룡 넉 장 · 동물 석 장** (scene-reveal §6 ·
 * §11 · 결정 076).
 *
 * 첫 묶음의 기준은 **여섯 카테고리 전부가 한 장씩 갖는다**였다. 한 카테고리에 두 장을
 * 넣는 대신 여섯을 고르게 채운 이유는 S1a 판이 카테고리 판이기 때문이다 — 아이가 고른
 * 칸에 장면이 없으면 그 칸이 판에서 사라진다 (결정 059의 자산 게이트).
 *
 * 결정 076이 공룡 블록을 먼저 채웠다: 대표(브라키오) 뒤로 종 셋(스테고 · 프테라 · 트리케라)이
 * 장면 주인공으로 다시 그려지면서 **공룡 블록의 종이는 넉 장 전부 긁기**가 됐다. 종 장면의
 * 변주키는 종 슬러그다 — `silhouetteArtOf`가 그대로 종 실루엣으로 푼다.
 *
 * 동물 라운드가 그 뒤를 이었다: 고양이·물고기가 같은 규칙으로 다시 그려지고(장면은 배경을
 * 조금 고쳐 교체), 강아지(마당)·코끼리(사바나)가 장면을 새로 얻어 **동물 블록도 석 장 전부
 * 긁기**가 됐다. 동물 장면은 전부 테마 자신의 도안(`plain`)이다.
 *
 * 순서는 카탈로그 순서 그대로다 (`CATEGORY_SLUGS`): 공룡 · 동물 · 탈것 · 자연 · 바다 · 우주.
 * 카테고리 안에서는 대표 다음 풀 순서다(공룡은 `DINOSAUR_SPECIES`, 동물은 강아지 · 코끼리).
 */
export const SCENES: readonly SceneArt[] = [
  BRACHIOSAURUS_VOLCANO,
  STEGOSAURUS_FERNS,
  PTERANODON_SEASIDE,
  TRICERATOPS_MEADOW,
  CAT_GARDEN,
  DOG_YARD,
  ELEPHANT_SAVANNA,
  CAR_TOWN,
  FLOWER_RAINBOW,
  FISH_REEF,
  ROCKET_SPACE,
]
