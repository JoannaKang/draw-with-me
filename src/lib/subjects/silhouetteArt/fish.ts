import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/fish.json'

/**
 * 물고기(흰동가리) — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 식별자 명세 (A4):
 *   · 무엇이: 흰동가리 옆모습, 오른쪽을 봄 — 몸을 가로지르는 흰 띠 · 둥근 지느러미 · 부채 꼬리 (이름표는 "물고기" 그대로)
 *   · 얼마나 크게: 몸통 길이 ÷ 몸 높이 = 1.8 · 꼬리 높이 = 몸 높이의 0.58 · 눈 지름 = 몸 높이의 0.12
 *   · 몇 개: 흰 띠 3(선 5) · 지느러미 5 · 꼬리살 2 · 입선 1
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/fish.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)이고, 눈·코는 채운 경로(`fills`, evenodd 반사광 구멍)다.
 *
 * outlines 구성 (`outlineRoles`):
 *   [0] boundary
 *   [1] part-edge:fin-tail
 *   [2] part-edge:body
 *   [3] part-edge:body
 *   [4] part-edge:body
 *   [5] part-edge:body
 *   [6] part-edge:fin-pectoral
 *   [7] mark:fin-tail
 *   [8] mark:fin-tail
 *   [9] mark:body
 *   [10] mark:body
 *   [11] mark:body
 *   [12] mark:body
 *   [13] mark:body
 *   [14] mark:body
 */
export const FISH_SILHOUETTE = heroArtOf('fish', DATA)
