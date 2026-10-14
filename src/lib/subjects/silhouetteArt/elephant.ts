import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/elephant.json'

/**
 * 코끼리 — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 식별자 명세 (A4):
 *   · 무엇이: 3/4 정면으로 선 아기 코끼리(오너 기준 도안) — 앞으로 휘어 끝이 말린 코 · 머리와 한 덩어리인 큰 귀(접힘 호) · 기둥 다리와 발톱 · 술 달린 꼬리 · 상아 없음
 *   · 얼마나 크게: 머리(꼭대기~턱) = 전체 높이의 0.55 · 가까운 귀 높이 = 머리 높이의 0.81 · 코 돌출(먼 눈~코끝) = 전체 가로의 0.22
 *   · 몇 개: 다리 4(발톱 2씩) · 귀 2(가까운 귀 홈 1 · 접힘 호 1) · 둥근 눈썹 2 · 코 주름 0(E5)
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/elephant.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)이고, 눈·코는 채운 경로(`fills`, evenodd 반사광 구멍)다.
 *
 * outlines 구성 (`outlineRoles`):
 *   [0] boundary
 *   [1] part-edge:body
 *   [2] part-edge:body
 *   [3] part-edge:head
 *   [4] part-edge:head
 *   [5] mark:body
 *   [6] mark:leg-front-near
 *   [7] mark:leg-front-near
 *   [8] mark:leg-front-far
 *   [9] mark:leg-front-far
 *   [10] mark:leg-back-near
 *   [11] mark:leg-back-near
 *   [12] mark:leg-back-far
 *   [13] mark:leg-back-far
 *   [14] mark:head
 *   [15] mark:head
 *   [16] mark:head
 *   [17] mark:head
 *   [18] mark:head
 *   [19] mark:head
 *   [20] mark:head
 */
export const ELEPHANT_SILHOUETTE = heroArtOf('elephant', DATA)
