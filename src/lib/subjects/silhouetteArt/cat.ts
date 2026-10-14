import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/cat.json'

/**
 * 고양이 — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 식별자 명세 (A4):
 *   · 무엇이: 앉은 새끼고양이 정면 — 뾰족귀 둘 · 볼 밖으로 부채꼴로 뻗은 수염 · 이마·몸·꼬리 줄무늬 · 역삼각 코와 W입
 *   · 얼마나 크게: 머리(귀끝~턱) = 전체 높이의 0.53 · 귀 높이 = 머리 높이의 0.17 · 눈 간격 = 머리 폭의 0.43
 *   · 몇 개: 수염 3+3 · 이마 줄무늬 3 · 몸 줄무늬 5(왼 3 · 오른 2) · 꼬리 띠 3 · 앞다리 가름선 4
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/cat.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)이고, 눈·코는 채운 경로(`fills`, evenodd 반사광 구멍)다.
 *
 * outlines 구성 (`outlineRoles`):
 *   [0] boundary
 *   [1] part-edge:body
 *   [2] part-edge:head
 *   [3] mark:tail
 *   [4] mark:tail
 *   [5] mark:tail
 *   [6] mark:body
 *   [7] mark:body
 *   [8] mark:body
 *   [9] mark:body
 *   [10] mark:body
 *   [11] mark:body
 *   [12] mark:body
 *   [13] mark:body
 *   [14] mark:body
 *   [15] mark:head
 *   [16] mark:head
 *   [17] mark:head
 *   [18] mark:head
 *   [19] mark:head
 *   [20] mark:head
 *   [21] mark:head
 *   [22] mark:head
 *   [23] mark:head
 *   [24] mark:head
 *   [25] mark:head
 *   [26] mark:head
 */
export const CAT_SILHOUETTE = heroArtOf('cat', DATA)
