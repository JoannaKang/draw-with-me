import type { ScratchArtwork } from '@/components/play/FillingBoard'
import type { PaintedArtwork } from '@/components/play/PaintingBoard'
import type { TracedArtwork } from '@/components/play/TracingSurface'
import type { MotionPreset, ThemeSlug } from '@/lib/subjects/themes'

/**
 * 세션이 그린 종이들 (play-loop §8.3 · D-59).
 *
 * `sessionStore`와 같은 자리에 산다 — React 밖의 객체 하나에 `useSyncExternalStore`가
 * 붙는 구조다 (결정 004). 저장 표시도, 저장 실패도 화면에 없다 (결정 017): 이 서랍은
 * 조용히 열리고 조용히 담긴다.
 *
 * **인메모리, 세션 수명.** 결정 017의 IndexedDB 영속화는 갤러리(SY) 라운드의 일이고,
 * 여기 레코드는 그때 그대로 한 줄씩 옮겨 담을 수 있는 모양이다 — 함수 없이 값만 있고,
 * S5를 다시 돌리는 데 필요한 세 겹과 동작 프리셋이 전부 들어 있다 (§8.3 재생 요구).
 */

/**
 * 종이가 지금 어느 장면에 있는가.
 *
 * 따라 그리기는 S3 → S4 → S5(`tracing` · `colouring` · `alive`, §8.3), 칠하기는
 * SF → S5, **긁기는 SR → S5** (scratch-loop §11.2 "현재 국면"). 한 레코드는 자기
 * 놀이의 값만 쓰고, `alive`는 셋이 함께 쓰는 마지막 자리다.
 *
 * **SR과 SF가 `filling`을 함께 쓴다.** 이 값이 세는 것은 "종이가 아이 앞에 있는
 * 국면"이지 화면 이름이 아니고, 그 국면은 두 놀이에서 같은 자리다 — 무엇이 그려지고
 * 있었는지는 `mode`가 이미 적어 두었다 (scene-reveal §2.3 "해석을 정하는 것은 mode").
 */
export type DrawingStage = 'tracing' | 'colouring' | 'filling' | 'alive'

/**
 * 어느 놀이의 종이인가 — **서수가 아니라 이름이다** (scene-reveal §2.3).
 *
 * 어제의 `level: 1`은 실루엣 채움이었고 오늘의 단계 1은 장면 스크래치다. 순서가 바뀔
 * 때마다 뜻이 바뀌는 값을 레코드에 적어 두면, 갤러리(SY)가 생기는 날 지난 작품이 틀린
 * 이름으로 열린다. 단계 서수는 카탈로그가 정하는 **파생값**이지 레코드의 것이 아니다.
 *
 * 세 이름은 하는 일의 이름이지 등급이 아니다 (§2.1 규칙 4) — 긁기 · 칠하기 · 따라 그리기.
 */
export type DrawingMode = 'scene' | 'silhouette' | 'tracing'

/** 단계는 앞으로만 간다. 늦게 도착한 옛 신호가 종이를 되감지 않는다. */
const STAGE_ORDER: readonly DrawingStage[] = ['tracing', 'colouring', 'filling', 'alive']

export type DrawingRecord = {
  /** 세션 안에서만 유일하면 된다 — 서랍이 세션과 함께 열리고 닫히기 때문이다. */
  readonly id: string
  readonly theme: ThemeSlug
  readonly variationKey: string
  /**
   * 이 그림이 살아나는 방식.
   *
   * 변주가 프리셋을 자체 지정하므로(결정 025 / D-30) 테마 slug만으로는 복원할 수 없다 —
   * 해석 결과를 그대로 담는다.
   */
  readonly motion: MotionPreset
  /** 어느 놀이의 종이인가 (§2.3). 아래 겹 중 어느 쪽이 채워지는지를 이 값이 가른다. */
  readonly mode: DrawingMode
  readonly stage: DrawingStage
  /**
   * 어느 장면이었는가 — `mode: 'scene'`의 종이에만 있다 (scene-reveal §2.3 신설 필드).
   *
   * 장면 자산 자체를 담지 않는 이유는 갤러리(SY)의 영속화 때문이다: 좌표를 잔뜩 든
   * 객체를 한 종이마다 복사해 두면 서랍이 그림보다 무거워지고, 다시 열 때 필요한 것은
   * **어느 장면이었는가** 하나다. 자산은 그 이름으로 다시 조회된다 (`sceneArtOf`).
   */
  readonly sceneSlug: string | null
  /** 단계 2 겹 ① 도안 선 + 겹 ②의 S3 몫. 한 획도 긋지 않았다면 없다. */
  readonly traced: TracedArtwork | null
  /** 단계 2 겹 ③ 색칠 + 겹 ②의 S4 몫. 색칠까지 가지 않았다면 없다. */
  readonly painted: PaintedArtwork | null
  /**
   * 단계 1의 두 겹 — 아이의 채움 전부와 소재 (§11.1).
   *
   * 안팎을 구분해 담지 않는다: 안팎은 실루엣이 정하는 파생값이고, 아이가 남긴 것은
   * 자국 그 자체다 (PRD 4.7).
   */
  readonly scratch: ScratchArtwork | null
  /**
   * 그림이 드러난 시각 — 아직이면 없다 (§11.2 "revealed 여부와 시각").
   *
   * 갤러리(SY)에서 공개 전에 멈춘 종이는 색 뭉치로 보인다. **구분하되 판정하지
   * 않는다** — "미완성"이라 부르지 않는다 (결정 022 항목 5).
   */
  readonly revealedAt: number | null
  readonly createdAt: number
  readonly updatedAt: number
}

export type DrawingPatch = {
  readonly stage?: DrawingStage
  readonly traced?: TracedArtwork
  readonly painted?: PaintedArtwork
  readonly scratch?: ScratchArtwork
}

const EMPTY: readonly DrawingRecord[] = []

let records: readonly DrawingRecord[] = EMPTY
let counter = 0
const listeners = new Set<() => void>()

function commit(next: readonly DrawingRecord[]) {
  // `sessionStore`와 같은 신호다: 아무것도 바뀌지 않은 갱신은 같은 배열을 돌려주므로
  // 구독자는 조용하고 `getSnapshot`은 흔들리지 않는다.
  if (next === records) return
  records = next
  for (const listener of listeners) listener()
}

function laterOf(current: DrawingStage, next: DrawingStage): DrawingStage {
  return STAGE_ORDER.indexOf(next) > STAGE_ORDER.indexOf(current) ? next : current
}

/** 종이 한 장을 서랍에 놓는다 — 세 놀이가 같은 자리에서 열린다 (§2.3). */
function lay(
  theme: ThemeSlug,
  variationKey: string,
  motion: MotionPreset,
  mode: DrawingMode,
  stage: DrawingStage,
  sceneSlug: string | null = null,
): string {
  const now = Date.now()
  const id = String(++counter)

  commit([
    ...records,
    {
      id,
      theme,
      variationKey,
      motion,
      mode,
      stage,
      sceneSlug,
      traced: null,
      painted: null,
      scratch: null,
      revealedAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ])

  return id
}

export const drawingsStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  getSnapshot(): readonly DrawingRecord[] {
    return records
  },

  getServerSnapshot(): readonly DrawingRecord[] {
    return EMPTY
  },

  /**
   * S0 시작 홀드 — 새 세션의 빈 서랍 (§8.4는 "이번 세션"만 센다).
   *
   * 회전 카운터와 같은 자리에서 불린다 (결정 036). 두 번 불려도 같은 빈 서랍이라
   * StrictMode에서도 안전하다.
   */
  beginSession() {
    counter = 0
    commit(EMPTY)
  },

  /**
   * S3 진입(= S2 `reveal` 완료) — 종이가 아이 앞에 놓였다 (§8.3 · D-58).
   *
   * S2에서는 만들지 않는다: 연출 중에 시계가 끝난 종이는 아직 종이가 아니고, 요약에도
   * 세지 않는다 (§8.1 S2 행).
   */
  open(theme: ThemeSlug, variationKey: string, motion: MotionPreset): string {
    return lay(theme, variationKey, motion, 'tracing', 'tracing')
  },

  /**
   * SF 진입(= S2 종이 도착) — 단계 1의 종이가 아이 앞에 놓였다 (§11.2 생성 시점).
   *
   * S2에서는 만들지 않는 것도 같다 (§4.4 · §9.3 S2 행): 내려오는 중에 시계가 끝난
   * 종이는 아직 아이 앞에 놓이지 않았고, 요약에도 세지 않는다.
   */
  openScratch(theme: ThemeSlug, variationKey: string, motion: MotionPreset): string {
    return lay(theme, variationKey, motion, 'silhouette', 'filling')
  },

  /**
   * SR 진입(= S2 덮인 종이 도착) — 긁기 종이가 아이 앞에 놓였다 (scene-reveal §2.3).
   *
   * 생성 시점도, 세는 방식도 채움 종이와 같다 (§9 S6 행 — 요약은 "종이가 아이 앞에 놓인
   * 횟수"이고 단계 1에서는 SR 진입 횟수다). 갈라지는 것은 `mode`와 장면 이름 하나뿐이라
   * 같은 몸통을 쓴다.
   */
  openScene(
    theme: ThemeSlug,
    variationKey: string,
    motion: MotionPreset,
    sceneSlug: string,
  ): string {
    return lay(theme, variationKey, motion, 'scene', 'filling', sceneSlug)
  },

  /**
   * 진행 갱신 — "언제 멈춰도 그 시점까지"가 성립하도록 (§8.3 · PRD 4.2).
   *
   * 없는 id도, 되돌아가는 단계도 조용히 아무 일도 아니다 (`nextStage`와 같은 규칙,
   * CLAUDE.md 규칙 4). 되돌아가는 단계와 함께 온 자료는 그래도 담는다 — 그 자료는
   * 아이가 그린 것이고, 늦게 왔다는 이유로 버릴 것이 아니다.
   */
  update(id: string, patch: DrawingPatch) {
    const index = records.findIndex((record) => record.id === id)
    if (index < 0) return

    const current = records[index]!
    const scratch = patch.scratch ?? current.scratch
    const next: DrawingRecord = {
      ...current,
      stage: patch.stage ? laterOf(current.stage, patch.stage) : current.stage,
      traced: patch.traced ?? current.traced,
      painted: patch.painted ?? current.painted,
      scratch,
      /* 드러난 시각은 한 번만 찍힌다 — 처음 공개된 그 순간이다 (§11.2). */
      revealedAt:
        current.revealedAt ?? (scratch !== null && scratch.revealed ? Date.now() : null),
    }

    if (
      next.stage === current.stage &&
      next.traced === current.traced &&
      next.painted === current.painted &&
      next.scratch === current.scratch &&
      next.revealedAt === current.revealedAt
    ) {
      return
    }

    const kept = [...records]
    kept[index] = { ...next, updatedAt: Date.now() }
    commit(kept)
  },
}
