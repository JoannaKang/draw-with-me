import { heroArtOf } from './sceneHero/handoff'
import DATA from './sceneHero/pteranodon.json'

/**
 * 프테라노돈 — 단계 1 장면 주인공 선화 (결정 076 · `Docs/design/scene-hero-art.md` v3.1).
 *
 * 공룡 블록의 종 도안이고 바닷가 장면의 주인공이다. 결정 061의 "정면 몸 + 펼친 대칭 날개"는
 * 기준 레퍼런스의 자세로 바뀌었다 — **언덕에 앉아** 위쪽 날개를 들고 앞 날개를 접어 땅을
 * 짚는다. 날지 않으므로 지면선·N3·F4에 예외가 필요 없다.
 *
 * 식별자 명세 (A4 — v2에서 날개뼈는 홑선: 앞전 외곽 한 줄이 뼈를 겸한다, Q2 결정):
 *   · 무엇이: 부리와 뒤로 뻗은 볏이 한 덩어리인 긴 머리 · 초승달로 쓸리는 넓은 막 날개 · 날개 손목의 작은 손
 *   · 얼마나 크게: 날개 끝-끝 = 외곽 박스 폭 · 머리 길이 = 날개 폭의 0.41 · 부리 = 머리의 0.53, 볏 = 머리의 0.47(위로 약 25°)
 *   · 몇 개: 날개 2(위로 든 날개 1 · 접어 땅을 짚은 날개 1) · 위 날개 버팀선 1 · 손가락 3 · 발가락 3
 *
 * **좌표·획은 ui의 데이터 파일 그대로다** (`sceneHero/pteranodon.json` — 다시 그리지 않는다).
 * 모든 획이 무대 단위 18(F1 한 굵기)이고, outlines의 구성은 JSON의 `outlineRoles`에 있다.
 * 눈은 채운 타원 + 반사광 구멍이다(`fills`, G1).
 */
export const PTERANODON_SILHOUETTE = heroArtOf('dinosaur', DATA)
