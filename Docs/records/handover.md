# 핸드오버 — 다음 세션 시작점

> 마지막 갱신: 2026-08-23 (코끼리 시범 + 디테일 상한 완화 6→12, 결정 065·066).
> 새 세션은 이 문서 → `Docs/records/decision-log.md`(001~066) → `Docs/design/` 순으로 읽으면
> 전체 맥락이 복원된다. 작업 방식은 `.claude/skills/cto/SKILL.md`(CTO 오케스트레이션) 참고.

---

## 1. 제품 한 줄과 현재 상태

만 2세 아이용 웹(iPad Safari + Apple Pencil) 그리기 놀이. **오너의 실사용 관찰(인사이트
6건)로 제품이 두 단계 구조로 개편됐다(결정 052 · `Docs/design/flows/scratch-loop.md`)**:

- **단계 1(기본) — 채우기 루프**: 빈 종이를 아무 색으로나 채우면 실루엣이 그 색을 오려내
  그림이 드러나고, 살아 움직인 뒤 다음 종이가 저절로 온다. 6라운드에서 배선 완료.
- **단계 2(휴면) — 따라 그리기 루프**: 코드·테스트 보존(렌더만 안 됨), 전환 UI 미구현.

**실기기 2차 관찰(결정 058)이 두 가지를 크게 바꿨다 — 카테고리 라운드(결정 058~063)**:
① 윤곽을 가이드 굵기에서 분리(경계 50/정체성 30, 전용 잉크 `--color-outline-ink`),
② **재생 목록이 카테고리 블록 연속**이 됐다(아이는 공룡 다음에 다른 공룡을 기대 — R3 기각,
같은 도안만 연속 금지). 고르기 판은 **카테고리 판(공룡·동물·탈것·자연·바다·우주) → 도안 판**
2단이고, 자산 게이트(자기 실루엣 있는 도안만 목록에)로 우주 칸은 아트가 생기면 선다.
공룡 블록 4장 실작 완료: 브라키오사우루스(기존 개칭)·스테고사우루스·프테라노돈·트리케라톱스.
이름은 상한(ko 8자/en 16자) 안이면 정식 명칭(결정 063).

**코끼리(아홉 번째 테마, 결정 065)**: 오너가 올린 색칠공부 PDF를 실루엣 문법으로 변환한
시범 — 동물 블록이 고양이·강아지·코끼리 3장이 됐다. 오너가 검토 중인 것은 **업로드 →
변환 → 카테고리 저장 기능**(후보 D 재편)이고, 이 시범의 품질이 그 기준이다. 코끼리는
단계 1 자산만 가진 첫 테마(`StageTwoThemeSlug` 분리 — 후보 F 각성 때 게이트 필요).

**정체성 획 상한 6 → 12 (결정 066)**: 따라 그리기 계약의 잔재 해제 — 획은 앱이 긋는다.
코끼리 2차 패스가 첫 적용(5→9획: 귀 이중선·코 마디 3·발톱 2). 기존 8테마 디테일 증량은
9획 코끼리의 과자극 여부 실기기 관찰 뒤 판단(후보 A에 편입).

지금 앱(Vercel = 브랜치 푸시 자동 배포): S0 시간 설정 → S1a 카테고리 판 → S1b 도안 판
(「뭐 그릴까?」, 세션 첫 1회) → S2 종이 도착(0.8초, 색 패드 먼저) → SF 칠하기(패드 6색
무지개) → 드러남 → S5 살아나기 → 자동 다음 종이(같은 카테고리 블록 순, max(20초, 탭+8초))
→ … → S6 요약. 보호자 「고르는 판」은 S5 코너(누르면 다음 블록이 바뀜 — R5'). 오프라인
지원(SW, 결정 054) 포함.

검수 경로: `/dev/scratch`(SF 단독), `/dev/art/silhouette`(실루엣 검수), `/dev/stage`(단계 2
놀이터 — 휴면이지만 살아 있음), `/dev/probe`(펜슬).

## 2. 저장소 좌표

- 브랜치: `claude/toddler-drawing-game-79y5h3` (유일한 브랜치 = GitHub 기본 = Vercel Production)
- 게이트: `npm run check` (typecheck + lint + vitest) — 6라운드 종결 시점 전부 통과
- 확인 경로: Vercel 프리뷰. 로컬 스크린샷은 Playwright — **프로덕션 빌드로**(`next build`
  + `next start`; 이 환경의 dev 서버는 하이드레이션이 안 됨). import는
  `/opt/node22/lib/node_modules/playwright/index.mjs`, executablePath
  `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`, iPad (gen 7) landscape.

## 3. 코드 지도 (단계 1 중심)

```
src/lib/subjects/    themes·variations·rotation(기존) + categories.ts(6종·Design·대표·풀)
                     + silhouette.ts(SilhouetteArt 타입 + silhouetteArtOf 도안 해석 +
                       hasOwnSilhouette 자산 게이트 + OUTLINE_WIDTH 50/IDENTITY_WIDTH 30)
                     + silhouetteArt/(**전부 실작** — 9테마 + 공룡 종 3, 임시 없음.
                       기하 계약 테스트: dinosaurSpecies·themeArt + geometry.ts 헬퍼)
                     + playlist.ts(카테고리 블록 이어붙임 · first R4'/nextBlock R5')
                     + naming.ts(이름표 키 해석)
src/lib/fill/        brush.ts(1.6W·필압 양자화) · coverage.ts(격자 집계) · reveal.ts(임계 하강)
src/lib/paint/       palette.ts — PAD_COLOURS 6색(무지개) + CRAYON_COLOURS 8색(단계 2 휴면)
src/lib/drawings/    drawingsStore — level(1|2)·scratch·revealedAt로 두 스키마 한 서랍
src/lib/offline/     서비스 워커 등록(프로덕션만) — public/sw.js와 짝
src/components/play/
  ScratchFlow        단계 1 컨테이너(순수 전이 nextStage · 종이별 key 재마운트)
  PaperArrival(S2) · FillingBoard+FillingSurface+PadRow(SF) · ScratchAliveBoard(S5)
  AliveStage(모션 래퍼 — 두 단계 공용) · PickBoardDoor(보호자 코너 자리/열쇠)
  PaperDoor · Sparkle · SubjectName(공용)
  PlayFlow · TracingBoard/Surface · PaintingBoard · MakingScene 등 — 단계 2 휴면(수정 금지)
```

패턴 규약: 시간은 순수 함수 경유(렌더 중 Date.now() 금지), 스토어는 React 밖 +
useSyncExternalStore, 색·크기 리터럴 금지(globals.css 토큰만), 죽은 i18n 키 금지,
무실패는 코드 계층에도(잘못된 전이 = 조용한 no-op), 활성화는 pointerdown(펜 우선 §3.1).

## 4. 작업 방식 (오너 합의사항 — 결정 031)

- **작게 쪼개서, 매 단계 오너에게 평문 코드 설명 + 스크린샷 보고.**
- CTO(Fable)가 계획 작성 → coder/ui/ux 에이전트에 워크트리 위임 → CTO 리뷰 → 머지·푸시.
  브랜치 커밋·푸시는 CTO만. 에이전트 워크트리에는 `npm ci` 필요.
- 규칙 7: 요청 없는 기능 금지, UI 변경은 전/후 스크린샷으로 승인.
- 설계 판단은 결정 기록에 번호로(현재 063까지).
- 워크트리 정리 전에 스크린샷을 먼저 옮긴다(한 번 잃었다).

## 5. 다음 후보

### ~~나머지 5종 실작 아트 라운드~~ ← **완료** (결정 064)
8테마 전부 실작. 남은 아트 관찰 항목: 꽃(줄기·잎 뭉툭 — 5종 중 R1 최약) · 사과(꼭지·잎
한 덩어리 인상) · 고양이 눈 점 획(트인 고리 재작업 — 다음 아트 패스).

### 후보 A — 실기기 관찰 라운드 (오너 주도, 코드 0)
쌓인 관찰 항목: 채움 임계 60/40 · 자동 다음 20초/8초 · 새 굵기 50이 테이블 건너에서
충분한지(결정 058 — 후보 65가 안전판) · 노랑 대비 1.97 · **보라 위 윤곽 2.69**(결정 058,
잉크가 아니라 보라 패드 쪽) · S5 축소 · 전환 중 앞 그림 순간이동 · 종이 도착 가시성 ·
iPadOS 오프라인/PWA/팜 리젝션 · **카테고리 관찰 4건(scratch-loop §8.6)**: 종을 다른
그림으로 알아보는가 / 블록 소진 전환을 어떻게 받는가 / 넉 장 연속이 반복으로 느껴지는가 /
보호자가 종 이름을 읽어 주는가.

### 후보 B — 우주 카테고리 아트 (§19 3-c)
로켓(대표)·우주비행사·행성·달·태양(별 제외 — 결정 060) + 새 테마 slug + 이름 쌍 →
여섯 번째 칸이 자동으로 선다. **3-b 실기기 관찰 후에**(§19 — 구조 검증이 물량에 앞선다).
그 뒤 3-d 소품 변주 실루엣(이름 상한 검사와 함께 — en 축약 다듬기 포함).

### 후보 C — ui 다듬기 라운드
S1b 카드 폭 24.3%(<28% 규격 — `--container-board` 848px 판단, 카테고리 라운드 이월) ·
카테고리 카드 겹침 규격 실기기 확인(§16 질문 16) · 물러남 톤 0.22 · 이름표 스타일 ·
반짝임 좌표 · 패드 질감 · 종이 도착 연출 · 전환 중 앞 그림 자세 · 보라 패드 밝기(윤곽
대비 3:1).

### 후보 D — SX 생성 파이프라인 (`Docs/design/flows/free-prompt.md`)
계약이 바뀌었다: 단계 1은 **닫힌 실루엣 + 윤곽 획**(SilhouetteArt)을 생성해야 하고,
**카테고리 라벨 1필드**가 추가됐다(scratch-loop §8.3 — 생성물 다음에 그 카테고리 블록이
이어진다). 재생 목록 착지 자리는 이미 있다. Vercel 환경변수 API 키, 안전 필터 양 언어.
**재편 검토 중(결정 065)**: 오너가 PDF/사진 **업로드 입력**을 타진 — 텍스트와 업로드는
같은 파이프라인의 두 입구다. 코끼리 시범(길 A: 세션에서 수동 변환)의 품질 평가가 선행하고,
기능화하면 기하 계약을 런타임 검증기로 옮기고 저장은 후보 E(IndexedDB)와 맞물린다.

### 후보 E — 갤러리·영속화
IndexedDB(결정 017) + 레코드 세션 id + SY 갤러리. `revealedAt`으로 "공개 전 색 뭉치"
구분(판정하지 않고 — 결정 022).

### 후보 F — G1 보호자 설정 + 단계 전환 UI
병기 끄기 · **놀이 단계 선택(단계 1/2)** — PRD 4.5 개정으로 자리가 생겼다. 단계 2 각성
때 motionOf 중복 정리, 팔레트 6색 통일 재판단(D-68).

## 6. 열린 항목 / 주의

- 실기기(iPadOS Safari) 오프라인 확인 — 결정 054의 남은 반쪽.
- 보조기술 사용자용 홀드 대체 경로 — 미해결(결정 032).
- sessionStorage 세션 복구(새로고침) — 미구현.
- 변주 카드 코너 슬롯(결정 048) · Canvas 브러시 질감 — 단계 2 계보의 이월 항목.
- PRD.md는 6라운드 종결 시점에 scratch-loop §14 개정안이 적용된 상태다(결정 057).
- 캔버스 목업("그려봐 칠하기 루프" 아티팩트)은 설계 시점 기준 — 코드가 진실.
