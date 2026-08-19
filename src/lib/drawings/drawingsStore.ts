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

/** 종이가 지금 어느 장면에 있는가 — S3 · S4 · S5 (§8.3). */
export type DrawingStage = 'tracing' | 'colouring' | 'alive'

/** 단계는 앞으로만 간다. 늦게 도착한 옛 신호가 종이를 되감지 않는다. */
const STAGE_ORDER: readonly DrawingStage[] = ['tracing', 'colouring', 'alive']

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
  readonly stage: DrawingStage
  /** 겹 ① 도안 선 + 겹 ②의 S3 몫. 한 획도 긋지 않았다면 없다. */
  readonly traced: TracedArtwork | null
  /** 겹 ③ 색칠 + 겹 ②의 S4 몫. 색칠까지 가지 않았다면 없다. */
  readonly painted: PaintedArtwork | null
  readonly createdAt: number
  readonly updatedAt: number
}

export type DrawingPatch = {
  readonly stage?: DrawingStage
  readonly traced?: TracedArtwork
  readonly painted?: PaintedArtwork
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
    const now = Date.now()
    const id = String(++counter)

    commit([
      ...records,
      {
        id,
        theme,
        variationKey,
        motion,
        stage: 'tracing',
        traced: null,
        painted: null,
        createdAt: now,
        updatedAt: now,
      },
    ])

    return id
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
    const next: DrawingRecord = {
      ...current,
      stage: patch.stage ? laterOf(current.stage, patch.stage) : current.stage,
      traced: patch.traced ?? current.traced,
      painted: patch.painted ?? current.painted,
    }

    if (
      next.stage === current.stage &&
      next.traced === current.traced &&
      next.painted === current.painted
    ) {
      return
    }

    const kept = [...records]
    kept[index] = { ...next, updatedAt: Date.now() }
    commit(kept)
  },
}
