import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/brachiosaurus.json'

/**
 * 브라키오사우루스 — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 공룡 카테고리의 대표 도안이고 화산 장면의 주인공이다. 결정 067의 카와이 몸틀(혹 다리
 * 둘 · R6 굵기의 목)은 기준 레퍼런스 실측(B4)으로 다시 그려지며 물러났다 — 가는 수직 목과
 * 기둥 다리 넷이 이 그림의 이름이다.
 *
 * 식별자 명세 (A4):
 *   · 무엇이: 거의 수직(약 85°)으로 선 가는 목 위의 위가 볼록한 둥근 머리 · 돔 몸통 · 바닥을 따라 흐르다 J자로 말려 올라가는 꼬리
 *   · 얼마나 크게: 목 폭 = 머리 높이의 0.35 · 목 길이 ≈ 머리 높이 0.9 · 머리 높이 = 몸통 높이의 0.58 · 외곽 박스 가로÷세로 1.36
 *   · 몇 개: 굵은 기둥 다리 4(앞다리 조금 더 김, 폭 ≥ 길이) · 발가락 고리 3/2 · 등 반점 9
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/brachiosaurus.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)로 그려지도록 짜여 있어 `SCENE_WIDTHS`의 두 hero 값이
 * 같아야 맞게 나온다. outlines의 구성(경계 · 부위 경계 · 표면 표식)은 JSON의 `outlineRoles`에
 * 있다. 눈은 채운 타원 + 반사광 구멍(`fills`, G1)이다.
 *
 * **이 자산은 실루엣 채움 종이로 돌지 않는다** (Q1). 공룡 블록의 종이는 넷 다 장면이고,
 * 소품 변주는 자산 게이트가 목록에 올리지 않는다 — `sceneHeroArt.test.ts`가 붙든다.
 */
export const DINOSAUR_SILHOUETTE = heroArtOf('dinosaur', DATA)
