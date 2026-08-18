# 그려봐 · Draw With Me

만 2세 아이가 외식 자리에서 5~15분 몰입할 수 있는 따라 그리기 · 색칠하기 놀이.
**iPadOS Safari + Apple Pencil**을 기준으로 만드는 웹앱이다.

- 제품 요구사항: [`Docs/PRD.md`](Docs/PRD.md)
- 설계 결정 기록: [`Docs/records/decision-log.md`](Docs/records/decision-log.md)
- 디자인 가이드라인: [`Docs/design/README.md`](Docs/design/README.md) *(작성 예정)*
- 작업 규칙: [`CLAUDE.md`](CLAUDE.md)

현재 상태: **개발 환경만 세팅됨.** 제품 기능은 아직 없고, 첫 화면은 환경이 살아 있는지와
Apple Pencil 입력이 실제로 잡히는지를 확인하는 점검용 화면이다.

---

## iPad에서 확인하기 (권장 경로)

로컬 개발 서버 없이, 브랜치에 푸시하면 Vercel이 프리뷰 URL을 만들어 준다.
저장소를 Vercel에 한 번만 연결해 두면 그 뒤로는 푸시할 때마다 자동이다.

1. iPad 브라우저에서 [vercel.com/new](https://vercel.com/new) 접속 → GitHub 계정으로 로그인
2. `JoannaKang/draw-with-me` 선택 → **Import**
3. 설정은 전부 기본값으로 둔다. Next.js가 자동 감지되고, 환경 변수는 아직 필요 없다.
4. **Deploy**

연결 후 동작:

| 푸시 대상 | 결과 |
|---|---|
| `claude/toddler-drawing-game-79y5h3` 등 작업 브랜치 | 커밋마다 새 **Preview** URL |
| 기본 브랜치 | **Production** URL |

> 지금은 저장소에 브랜치가 `claude/toddler-drawing-game-79y5h3` 하나뿐이라 이 브랜치가
> GitHub의 기본 브랜치이자 Vercel의 Production 브랜치가 된다. 나중에 `main`을 만들면
> Vercel 프로젝트 설정 → Git → Production Branch를 `main`으로 바꿔 준다.

프리뷰 URL은 Vercel 대시보드의 Deployments 탭에서 확인한다. iPad에서 열고
**공유 → 홈 화면에 추가**를 하면 주소창 없는 전체 화면으로 뜬다 (실사용에 가까운 상태로 확인 가능).

---

## 로컬 개발 (가능한 경우)

```bash
npm install
npm run dev      # http://localhost:3000
```

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run test` | 테스트 1회 실행 |
| `npm run test:watch` | 테스트 감시 모드 (TDD용) |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | ESLint |
| `npm run check` | 타입 + 린트 + 테스트 — 커밋 전 게이트 |

Node 22 기준 (`.nvmrc`).

---

## 구조

```
src/
  app/                     # App Router. layout.tsx에 iPad 뷰포트/메타 설정
    globals.css            # 디자인 토큰 + iPad 입력 관련 전역 규칙
  components/
    LanguageToggle.tsx     # 보호자용 한/영 전환 (PRD 4.6)
    PencilProbe.tsx        # 펜슬 입력 점검용. 캔버스가 생기면 삭제 예정
  lib/i18n/
    locales.ts             # 지원 로케일 + 기기 언어 해석
    localeStore.ts         # React 밖 로케일 상태 (결정 004)
    LocaleProvider.tsx     # useLocale() → { locale, setLocale, t }
    dictionaries/          # ko가 키의 기준, en-GB는 타입으로 강제
Docs/
```

### 문자열 추가하는 법

`dictionaries/ko.ts`에 키를 넣으면 `en-GB.ts`가 타입 에러를 낸다. 채우면 끝이고,
키 누락과 빈 문자열은 테스트가 막는다. 컴포넌트에서는 `t('some.key')`로만 쓴다.
