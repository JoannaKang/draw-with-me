/**
 * 무대가 손을 읽는 정책 — 순수 함수 (팜 리젝션 · D-48, 결정 041·051, 오너 실기기 관찰).
 *
 * 관찰: 아이가 아이패드를 잡은 손으로 캔버스 밖을 짚으면, 그때부터 펜을 아무리 문질러도
 * 색이 안 칠해졌다. 앞 장부는 **그리는 포인터 하나**를 전제했고, 그 자리는 그 포인터의
 * up/cancel이 표면에 와야만 비었다. 유리를 쥔 손이 끼어 브라우저가 끝을 다른 데로 보내거나
 * 아예 보내지 않으면 자리는 영원히 차 있고, 뒤에 오는 펜 down은 전부 "둘째 손"으로
 * 걸렸다 — 펜이 한 번 관측된 뒤라 touch로 들어오는 손도 전부 걸렸다. 아무도 못 그린다.
 *
 * 그래서 규칙이 바뀐다. 끝 이벤트가 오기를 기다리는 자리는 하나도 없다:
 *
 *   1. **펜은 언제나 이긴다.** 펜 down은 어떤 상태에서도 새 자국을 시작한다. 그리던 손이
 *      있었으면(펜이든 손가락이든, 끝을 못 들은 손이든) 그 자국을 그 자리에서 확정한다.
 *   2. **포인터는 id별로 장부에 있다.** 손바닥이 몇 개 눌려 있어도 펜의 자국과 무관하다.
 *   3. **손가락도 그린다** (무실패 — 펜 없는 아이). 다만 펜이 그리는 동안, 그리고 마지막
 *      펜 이벤트 뒤 `PEN_GRACE_MS` 안에는 touch가 자국을 시작하지 않는다 — 펜을 들었다
 *      놓는 사이 손바닥이 그리지 않게. 그 사이 눌린 touch는 뗄 때까지 아무것도 아니다.
 *   4. **취소는 그 자국만 끝낸다.** 전역 상태를 지우지 않는다. 다음 down은 늘 깨끗하다.
 *   5. 새 down이 아닌 손은 자국을 시작하지 못한다 (결정 051) — 무대를 벗어났다 돌아온,
 *      여기서 눌린 적 있는 손만 move로 다시 잡힌다 (§5.6).
 *
 * 손바닥에는 **아무 반응도 없다**: 걸린 touch의 판정은 `release: false, carry: false`라
 * 자국도, 놓이는 자국도, 화면이 바뀔 일도 없다.
 */

/**
 * 마지막 펜 이벤트 뒤 touch가 자국을 시작하지 못하는 시간.
 *
 * 펜을 들었다 다시 대는 사이(아이의 획과 획 사이)에 손날이 유리에 먼저 닿는 시간이다.
 * 이보다 길면 펜을 내려놓고 손가락으로 바꾼 아이가 "안 그려진다"를 겪는다.
 */
export const PEN_GRACE_MS = 500

export type HandSignal = {
  /**
   * `down` 눌림 · `move` 이동 · `leave` 무대를 벗어남(손은 유리 위) ·
   * `lift` 뗐거나 브라우저가 가져감(up/cancel — 둘은 같은 일이다).
   */
  readonly kind: 'down' | 'move' | 'leave' | 'lift'
  readonly id: number
  /** `pointerType` 그대로 — pen · touch · mouse. */
  readonly type: string
  /** 이벤트의 시각(ms). 같은 시계에서 온 값끼리만 비교한다. */
  readonly time: number
  /** 눌린 버튼. move에서만 본다 — 0이면 떠 있는 손(호버)이다. */
  readonly buttons?: number
}

type Pressed = {
  readonly type: string
  /** 이 손은 뗄 때까지 자국을 시작하지 못한다 — 펜 곁의 손바닥, 자리를 넘겨준 손. */
  readonly benched: boolean
}

export type HandState = {
  /** 이 표면에서 눌린 뒤 아직 떼지 않은 포인터들. 무대를 벗어난 손도 여기 남는다. */
  readonly pressed: ReadonlyMap<number, Pressed>
  /** 지금 자국을 긋고 있는 포인터. */
  readonly drawing: number | null
  /** 마지막 펜 이벤트의 시각 — 호버도 친다(펜이 곧 닿는다는 뜻이다). */
  readonly lastPen: number | null
}

export type HandVerdict = {
  readonly state: HandState
  /** 긋던 자국을 여기서 확정한다(있었다면). */
  readonly release: boolean
  /** 이 신호의 포인터가 그리는 손이다 — 이 점을 싣는다. `release`와 함께면 새 자국이다. */
  readonly carry: boolean
}

export const initialHand: HandState = { pressed: new Map(), drawing: null, lastPen: null }

/** 새 종이 — 눌린 손도, 긋던 손도 놓는다. 펜을 언제 봤는지는 남는다(같은 펜이다). */
export function resetHand(state: HandState): HandState {
  return { pressed: new Map(), drawing: null, lastPen: state.lastPen }
}

const isPen = (type: string) => type === 'pen'

/** 펜이 지금 자국을 긋고 있는가. */
function penDrawing(state: HandState): boolean {
  const drawing = state.drawing === null ? undefined : state.pressed.get(state.drawing)
  return drawing !== undefined && isPen(drawing.type)
}

/** 펜이 무대를 쥐고 있는가 — 그리는 중이거나, 방금 있었다. touch는 이 동안 시작하지 못한다. */
function penHolds(state: HandState, time: number): boolean {
  if (penDrawing(state)) return true
  return state.lastPen !== null && time - state.lastPen < PEN_GRACE_MS
}

/** 장부의 한 줄을 바꾼 새 장부. */
function withPressed(
  pressed: ReadonlyMap<number, Pressed>,
  edit: (next: Map<number, Pressed>) => void,
): ReadonlyMap<number, Pressed> {
  const next = new Map(pressed)
  edit(next)
  return next
}

/** 자리를 넘겨준 손 — 뗄 때까지 다시 시작하지 못한다(잡은 손이 되돌아와 그리지 않게). */
function bench(next: Map<number, Pressed>, id: number | null) {
  if (id === null) return
  const entry = next.get(id)
  if (entry !== undefined) next.set(id, { ...entry, benched: true })
}

const ignore = (state: HandState): HandVerdict => ({ state, release: false, carry: false })

/**
 * 이 손이 그리는 손이 된다 — 그리던 손이 있었으면 그 자국은 여기서 확정된다.
 *
 * 같은 id가 down으로 다시 왔다면 앞 자국의 끝을 못 들은 것이다. 그것도 확정하고 새
 * 자국이다 — 끝을 기다리는 자리가 없어야 잃어버린 끝이 무대를 잠그지 못한다.
 */
function takeOver(state: HandState, signal: HandSignal, lastPen: number | null): HandVerdict {
  const release = state.drawing !== null
  const pressed = withPressed(state.pressed, (next) => {
    if (state.drawing !== signal.id) bench(next, state.drawing)
    if (signal.kind === 'down') next.set(signal.id, { type: signal.type, benched: false })
  })
  return {
    state: { pressed, drawing: signal.id, lastPen },
    release,
    carry: true,
  }
}

function down(state: HandState, signal: HandSignal): HandVerdict {
  /* 펜은 언제나 이긴다. */
  if (isPen(signal.type)) return takeOver(state, signal, signal.time)

  const blocked =
    /* 펜이 긋는 자리는 무엇에게도 넘어가지 않는다 — 마우스에게도. */
    penDrawing(state) ||
    /* 펜 곁의 touch는 손바닥이다. */
    (signal.type === 'touch' && penHolds(state, signal.time))

  if (blocked) {
    return {
      ...ignore(state),
      state: {
        ...state,
        pressed: withPressed(state.pressed, (next) =>
          next.set(signal.id, { type: signal.type, benched: true }),
        ),
      },
    }
  }

  /* 가장 나중에 닿은 손가락이 그린다 — 먼저 얹힌 손이 종이를 잠그지 않는다. */
  return takeOver(state, signal, state.lastPen)
}

function move(state: HandState, signal: HandSignal): HandVerdict {
  const lastPen = isPen(signal.type) ? signal.time : state.lastPen
  const seen: HandState = lastPen === state.lastPen ? state : { ...state, lastPen }

  if (signal.id === state.drawing) return { state: seen, release: false, carry: true }

  /* 무대에 돌아온 손 (§5.6) — 여기서 눌렸고, 걸리지 않았고, 아직 유리 위에 있는 손만. */
  const entry = state.pressed.get(signal.id)
  if (entry === undefined || entry.benched || signal.buttons === 0) return ignore(seen)

  if (isPen(signal.type)) return takeOver(seen, signal, lastPen)
  if (state.drawing !== null) return ignore(seen)
  if (signal.type === 'touch' && penHolds(state, signal.time)) return ignore(seen)

  return takeOver(seen, signal, lastPen)
}

function leave(state: HandState, signal: HandSignal): HandVerdict {
  const lastPen = isPen(signal.type) ? signal.time : state.lastPen
  if (signal.id !== state.drawing) {
    return ignore(lastPen === state.lastPen ? state : { ...state, lastPen })
  }
  return { state: { ...state, drawing: null, lastPen }, release: true, carry: false }
}

function lift(state: HandState, signal: HandSignal): HandVerdict {
  const lastPen = isPen(signal.type) ? signal.time : state.lastPen
  const pressed = state.pressed.has(signal.id)
    ? withPressed(state.pressed, (next) => next.delete(signal.id))
    : state.pressed
  const release = signal.id === state.drawing
  return {
    state: { pressed, drawing: release ? null : state.drawing, lastPen },
    release,
    carry: false,
  }
}

/** 신호 하나를 읽는다 — 새 장부와, 그리던 자국·이 점에 대해 할 일. */
export function readHand(state: HandState, signal: HandSignal): HandVerdict {
  switch (signal.kind) {
    case 'down':
      return down(state, signal)
    case 'move':
      return move(state, signal)
    case 'leave':
      return leave(state, signal)
    case 'lift':
      return lift(state, signal)
  }
}
