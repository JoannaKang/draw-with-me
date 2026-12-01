@AGENTS.md

# 그려봐 (Draw With Me)

만 2세 아이가 외출 상황에서 5~15분 몰입할 수 있는 웹 기반 따라 그리기 · 색칠하기 놀이.
제품 요구사항은 `Docs/PRD.md`, 결정 기록은 `Docs/records/decision-log.md`에 있다.
**진행 상황과 다음 작업 후보는 `Docs/records/handover.md`** — 새 세션은 여기부터 읽는다.

## 실행 환경

- 대상: **iPadOS Safari + Apple Pencil**. 데스크톱은 개발 편의용일 뿐 타깃이 아니다.
- 확인 경로: 로컬 개발 서버가 아니라 **Vercel 프리뷰 배포**. 브랜치에 푸시하면 프리뷰 URL이 생긴다.

## 스택

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Vitest + Testing Library.

## 명령어

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run test` | 단위/컴포넌트 테스트 (감시 모드는 `test:watch`) |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | ESLint |
| `npm run check` | 위 세 가지 한 번에 — 커밋 전 기본 게이트 |

## 협업 구조 (멀티 에이전트)

작업은 CTO(오너 플랜의 최상급 모델 — 결정 080)가 오케스트레이션한다 — 워크플로는 `.claude/skills/cto/SKILL.md`,
팀 정의는 `.claude/agents/`:

- `ux` — 플로우·인터랙션 설계 (산출물: `Docs/design/` 문서)
- `ui` — 디자인 토큰·스타일링·시각 검증
- `coder` — TDD 기능 구현

일반적인 순서는 ux → ui → coder → ui(검증). 브랜치 커밋과 푸시는 CTO만 한다.

## 작업 규칙

1. **디자인 가이드라인 우선.** 색·타이포·간격·터치 타깃 규격이 `Docs/design/`에 정해지기 전에는 화면을 임의 색상으로 만들지 않는다. 값은 `src/app/globals.css`의 토큰에서만 온다.
2. **TDD.** 기능은 실패하는 테스트 → 구현 → 정리 순으로. 한 번에 여러 기능을 얹지 않는다.
3. **문자열 하드코딩 금지.** 사용자에게 보이는 모든 텍스트는 `src/lib/i18n/dictionaries/`를 거친다. ko가 키의 기준이고, en-GB는 타입으로 강제된다(영국식 철자).
4. **실패 상태를 만들지 않는다.** PRD의 핵심 원칙 — 경고·감점·"다시 하세요"류 피드백은 어떤 형태로도 넣지 않는다.
5. **아이 손가락 기준.** 터치 타깃은 넉넉하게, 확대/선택/콜아웃은 막는다(`globals.css`에 기본 처리됨).
6. 설계에 영향을 주는 판단을 했다면 `Docs/records/decision-log.md`에 번호를 붙여 남긴다.
7. **요청하지 않은 기능은 임의로 추가하지 않는다.** 기능을 추가하기 전에는 반드시 작업자의 승인을 받는다. 승인 요청 시 코드의 어느 부분이 어떻게 바뀌는지 구체적으로 설명하고, UI 변경이 생긴다면 전/후 스크린샷으로 명확히 보여준다.
