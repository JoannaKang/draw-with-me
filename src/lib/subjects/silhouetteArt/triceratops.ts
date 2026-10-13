import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/triceratops.json'

/**
 * 트리케라톱스 — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 공룡 블록의 종 도안이고 꽃 들판 장면의 주인공이다. 얼굴과 프릴이 **외곽 한 줄**이고
 * (v3.1 — 머리를 따로 그으면 프릴이 "구름"으로 읽혔다), 주둥이는 부리가 아니라 둥근 얼굴 +
 * 코뿔이다(오너 확정 해석 ②).
 *
 * 식별자 명세 (A4):
 *   · 무엇이: 둥근 얼굴과 한 외곽으로 이어진 얕은 물결 프릴 · 이마의 짧은 눈썹뿔과 코뿔(앞으로 약 30°, 밑동선 보임)
 *   · 얼마나 크게: 프릴 높이 = 머리 높이의 1.65 · 눈썹뿔 = 머리 높이의 0.55 · 머리+프릴 = 전체 길이의 0.46
 *   · 몇 개: 뿔 3 · 프릴 물결 약 7(깊이÷주기 0.17) · 다리 4 · 발가락 고리 3/2 · 반점 4
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/triceratops.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)이고, outlines의 구성은 JSON의 `outlineRoles`에 있다.
 * 눈과 콧구멍은 `fills`다(G1 · G4).
 */
export const TRICERATOPS_SILHOUETTE = heroArtOf('dinosaur', DATA)
