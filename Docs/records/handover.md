# 핸드오버 — 다음 세션 시작점

> 마지막 갱신: 2026-08-21 (6라운드 — 스크래치 루프 배선 완료 시점).
> 새 세션은 이 문서 → `Docs/records/decision-log.md`(001~057) → `Docs/design/` 순으로 읽으면
> 전체 맥락이 복원된다. 작업 방식은 `.claude/skills/cto/SKILL.md`(CTO 오케스트레이션) 참고.

---

## 1. 제품 한 줄과 현재 상태

만 2세 아이용 웹(iPad Safari + Apple Pencil) 그리기 놀이. **오너의 실사용 관찰(인사이트
6건)로 제품이 두 단계 구조로 개편됐다(결정 052 · `Docs/design/flows/scratch-loop.md`)**:

- **단계 1(기본) — 채우기 루프**: 빈 종이를 아무 색으로나 채우면 실루엣이 그 색을 오려내
  그림이 드러나고, 살아 움직인 뒤 다음 종이가 저절로 온다. **6라운드에서 전부 구현·배선 완료.**
- **단계 2(휴면) — 따라 그리기 루프**: 2~3라운드에서 완성한 S3/S4 구조. 코드·테스트 전부
  보존(렌더만 안 됨), 보호자 설정으로 켜는 전환 UI는 미구현.

지금 앱(Vercel = 브랜치 푸시 자동 배포): S0 시간 설정 → S1 테마/변주판(세션 첫 1회) →
S2 종이 도착(0.8초, 색 패드가 먼저 와 있음) → SF 마음껏 칠하기(원형 패드 6색 무지개 ·
브러시 1.6W 필압 매핑 · 격자 커버 집계) → 드러남(임계 시간 하강 · 윤곽 자가 드로잉 ·
밖 물러남 0.22 · 이름표 · 들린 모서리) → S5 살아나기(오려진 작품 · 탭 반응 · 「또 그리기」)
→ 자동 다음 종이(max(20초, 마지막 탭+8초), 탭 되감기, 재생 목록 결정적 · 테마 연속 금지)
→ … → S6 요약. 보호자 「고르는 판」은 S5에서만 코너에. 오프라인 지원(SW, 결정 054) 포함.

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
src/lib/subjects/    themes·variations·rotation(기존) + silhouette.ts(SilhouetteArt 타입)
                     + silhouetteArt/(공룡·고양이·차 실작, 5종 임시) + playlist.ts(재생 목록)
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
- 설계 판단은 결정 기록에 번호로(현재 057까지).
- 워크트리 정리 전에 스크린샷을 먼저 옮긴다(한 번 잃었다).

## 5. 다음 후보

### 후보 A — 실기기 관찰 라운드 (오너 주도, 코드 0)
6라운드 산출물이 관찰 항목을 여럿 쌓았다: 채움 임계 60/40 체감 · 자동 다음 20초/8초 체감 ·
경계 윤곽 W가 형상을 먹는 정도 · 노랑 대비 1.97 · S5 축소 · 전환 중 앞 그림 순간이동 ·
종이 도착 가시성 · iPadOS 오프라인/PWA/팜 리젝션. **다음 튜닝의 기준은 전부 실기기다
(결정 051).**

### 후보 B — 아트 라운드
나머지 5종(토끼·곰·꽃·나비·물고기) 실루엣 실작(현재 볼록 껍질 임시) + 고양이 수염(0.6W
규약으로 가능해짐) + 임시 5종 R5·R6 기하 테스트. R1(알아보임) 기준은 결정 055.

### 후보 C — ui 다듬기 라운드
물러남 톤 0.22 확정 · 이름표 스타일 · 반짝임 좌표 · 패드 질감 · 종이 도착 연출(기울기·
낙하 곡선) · 전환 중 앞 그림 자세.

### 후보 D — SX 생성 파이프라인 (`Docs/design/flows/free-prompt.md`)
계약이 바뀌었다: 단계 1은 **닫힌 실루엣 + 윤곽 획**(SilhouetteArt)을 생성해야 한다(기존
따라 그리기 획 계약이 아니라). 재생 목록의 `first()`가 생성물을 줄 맨 앞에 세우는 자리는
이미 있다. Vercel 환경변수 API 키, 안전 필터 양 언어.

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
