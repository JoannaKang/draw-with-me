import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/dog.json'

/**
 * 강아지 — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 식별자 명세 (A4):
 *   · 무엇이: 앉은 강아지 정면 — 얼굴 옆으로 늘어진 귀 · 큰 검은 코 · ω입 · 위로 말린 꼬리 · 볼록한 엉덩이
 *   · 얼마나 크게: 머리 = 전체 높이의 0.51 · 늘어진 귀 길이 = 머리 높이의 0.6 · 코 폭 = 얼굴 폭의 0.26
 *   · 몇 개: 귀 2 · 앞다리 가름선 3 · 엉덩이(뒷다리) 1 · 꼬리 1
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/dog.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)이고, 눈·코는 채운 경로(`fills`, evenodd 반사광 구멍)다.
 *
 * outlines 구성 (`outlineRoles`):
 *   [0] boundary
 *   [1] part-edge:body
 *   [2] part-edge:haunch
 *   [3] part-edge:head
 *   [4] part-edge:ear-left
 *   [5] part-edge:ear-right
 *   [6] mark:body
 *   [7] mark:body
 *   [8] mark:body
 *   [9] mark:head
 *   [10] mark:head
 *   [11] mark:head
 */
export const DOG_SILHOUETTE = heroArtOf('dog', DATA)
