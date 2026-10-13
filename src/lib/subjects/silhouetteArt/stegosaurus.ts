import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/stegosaurus.json'

/**
 * 스테고사우루스 — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 공룡 블록의 종 도안이고 고사리 숲 장면의 주인공이다. 결정 067의 "골판 셋 · 혹 다리 둘"은
 * 기준 레퍼런스 실측(B4 · C2)으로 다시 그려지며 물러났다 — 떨어져 선 잎 모양 골판 아홉이
 * 이 그림의 이름이다.
 *
 * 식별자 명세 (A4):
 *   · 무엇이: 등을 따라 떨어져 선 잎 모양 골판 · 꼬리 끝 작은 가시 · S자로 솟은 짧은 목 위의 작은 공 머리
 *   · 얼마나 크게: 최대 골판 = 몸통 높이의 0.32(등 꼭대기) · 머리 길이 = 전체의 0.21 · 꼬리 끝 높이 = 전체의 0.25
 *   · 몇 개: 골판 9 · 꼬리가시 2 · 다리 4(뒷다리 조금 더 김) · 발가락 고리 3/2 · 반점 8
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/stegosaurus.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)이고, outlines의 구성은 JSON의 `outlineRoles`에 있다.
 * 눈은 채운 타원 + 반사광 구멍, 콧구멍은 작은 채운 타원이다(`fills`, G1 · G4).
 */
export const STEGOSAURUS_SILHOUETTE = heroArtOf('dinosaur', DATA)
