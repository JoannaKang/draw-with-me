/**
 * 드러남의 임계, 시간과 함께 (scratch-loop §6.1 · scene-reveal §5.1).
 *
 * | t (첫 자국부터)  | 칠하기 a(t)/b(t) | 긁기 c(t)/d(t) |
 * | 0 ~ 60초         | 60% / 40%        | 50% / 35%      |
 * | 60 ~ 180초       | 선형 하강        | 선형 하강      |
 * | 180초 ~          | 30% / 20%        | 25% / 18%      |
 *
 * **왜 내려오는가**: 고정 임계는 반드시 어떤 아이에게 막다른 길이 된다 — 손이 느리거나,
 * 작은 원만 그리거나, 한 자리만 문지르는 아이. 내려오는 임계는 **보이지 않는 관대함**이라
 * 재촉이 아니다(결정 024 / D-31이 금지한 것은 보이는 신호다). 최장 3분이면 온다.
 *
 * **왜 긁기가 더 낮은가** (scene-reveal §5.1): 채움 루프에서 임계가 높아야 했던 이유는
 * **아이의 색이 곧 형태**였기 때문이다 — 적게 칠하면 드러날 그림이 적다. 장면에서는
 * 형태를 선화가 보증하고 색만 아이가 공급하므로, 절반쯤 열린 장면도 무엇인지 읽힌다.
 * 그리고 긁기에서 임계가 정하는 것은 **드러남이 아니라 마무리의 리듬**이다: 긁는 자리는
 * 이미 긁는 순간 드러나 있다.
 *
 * `activeMs`는 **활동 시간**이다 — 첫 자국부터 재고, 일시정지 중에는 멈춘다(§9.4).
 * 무엇을 활동으로 셀지는 호출자가 정한다: 이 모듈은 시계를 갖지 않는다.
 */

const HOLD_MS = 60_000
const FLOOR_MS = 180_000

const OPENING = { inside: 0.6, overall: 0.4 } as const
const FLOOR = { inside: 0.3, overall: 0.2 } as const

/** 긁기의 두 조건 — C(주인공 안)와 D(종이 전체) (scene-reveal §5.1). */
const SCENE_OPENING = { inside: 0.5, overall: 0.35 } as const
const SCENE_FLOOR = { inside: 0.25, overall: 0.18 } as const

export type RevealThreshold = { readonly inside: number; readonly overall: number }

/** 두 값 사이를 60초부터 180초까지 곧게 내려오는 한 자리. */
function descending(
  activeMs: number,
  opening: RevealThreshold,
  floor: RevealThreshold,
): RevealThreshold {
  if (typeof activeMs !== 'number' || !Number.isFinite(activeMs) || activeMs <= HOLD_MS) {
    return { ...opening }
  }
  if (activeMs >= FLOOR_MS) return { ...floor }

  const along = (activeMs - HOLD_MS) / (FLOOR_MS - HOLD_MS)
  return {
    inside: opening.inside + along * (floor.inside - opening.inside),
    overall: opening.overall + along * (floor.overall - opening.overall),
  }
}

/** 칠하기(단계 2)의 공개 임계 — A(실루엣 안) · B(종이 전체). */
export function revealThreshold(activeMs: number): RevealThreshold {
  return descending(activeMs, OPENING, FLOOR)
}

/**
 * 긁기(단계 1)의 **주인공 마무리** 임계 — C(주인공 안) · D(종이 전체).
 *
 * 둘 중 먼저 닿는 쪽이다(OR): 주인공 위를 지나간 아이는 C가 빨리 오르고, 구석부터 넓게
 * 긁는 아이는 D가 오른다 — 주인공이 어디 있는지 몰라도 반드시 닿는 경로가 있다.
 */
export function sceneFinishThreshold(activeMs: number): RevealThreshold {
  return descending(activeMs, SCENE_OPENING, SCENE_FLOOR)
}

/**
 * 임계에 닿은 손이 쉬어야 하는 시간 (scene-reveal §5.2 시작 시점 — 오너 실기기 관찰 개정).
 *
 * 설계는 "임계에 닿은 자국이 끝날 때(`pointerup`) 또는 1.5초 뒤 중 이른 쪽"이었다. 실기기에서
 * 그 규칙은 **한창 긁는 손을 끊었다**: 획과 획 사이의 짧은 뗌마다 마무리가 열려, 아이 눈에는
 * 자기가 긁지 않은 자리가 갑자기 하얘지는 일이 된다. 임계는 "다 나왔다"를 아는 자리이지
 * 아이의 손이 멈췄다고 말하는 자리가 아니었다.
 *
 * 그래서 조건이 하나 늘었다 — **임계 도달 AND 마지막 획에서 이만큼 쉼**. 긁는 동안에는
 * 어떤 경우에도 발동하지 않고, 획이 이어지면 호출자가 이 시계를 0부터 다시 잰다.
 */
export const SCENE_QUIET_MS = 1500

/**
 * 마무리가 열리기까지 남은 조용한 시간. 0이면 지금 열린다.
 *
 * 시계를 갖지 않는다 — 무엇을 "쉼"으로 셀지(일시정지 중에는 쉬는 것이 아니다)는 호출자가
 * 정한다. 말이 안 되는 값은 **방금 그은 손**으로 읽는다: 이 함수가 틀리는 방향은 언제나
 * 기다리는 쪽이어야 한다 (무실패 원칙 — 손을 뺏지 않는다).
 */
export function sceneFinishWaitLeft(quietMs: number): number {
  if (typeof quietMs !== 'number' || !Number.isFinite(quietMs) || quietMs <= 0) {
    return SCENE_QUIET_MS
  }
  return Math.max(0, SCENE_QUIET_MS - quietMs)
}

/**
 * 드러난 주인공이 스스로 깨어나기까지 지켜보는 시간 — 마무리가 끝난 순간부터
 * (scene-reveal §5.5 개정 · 문 B안, 오너 승인 2026-10-13).
 *
 * 긁는 종이에서 S5로 가는 길은 들린 모서리(문) 하나였다. 실기기에서 아이는 그것이 문인 줄
 * 몰랐고 보호자가 대신 눌렀다 — 길이 하나뿐인 관문은 그 길을 모르는 아이에게 막다른
 * 길이다(§5.3). 그래서 문을 걷고, 다 드러난 주인공이 **스스로** 깨어난다. S5 → 다음
 * 종이(`useAutoNextPaper`)와 같은 문법이라 아이에게 새로 배울 것이 없다.
 */
export const SCENE_WAKE_WATCH_MS = 6_000

/**
 * 드러난 뒤 마지막 손으로부터의 조용한 시간 (같은 개정).
 *
 * 아이가 계속 긁는 동안에는 주인공이 깨어나지 않는다 — 손이 닿을 때마다 이 시계가
 * 처음으로 돌아간다. 다음 종이의 조용한 시계(`QUIET_MS`)와 같은 8초다.
 */
export const SCENE_WAKE_QUIET_MS = 8_000

/**
 * 깨어나기까지 남은 활동 시간. 0이면 지금 깨어난다.
 *
 * 깨어나는 시각 = `max(드러남 + 6초, 마지막 입력 + 8초)` — 두 값을 따로 재지 않고 늦은
 * 쪽 하나로 든다. `sinceTouchMs`가 `null`이면 드러난 뒤로 손이 닿지 않았다.
 *
 * 시계를 갖지 않는다 — 두 값 모두 호출자의 **활동 시계** 위에서 잰 것이다(일시정지 중에는
 * 흐르지 않는다). 말이 안 되는 값은 **방금**으로 읽는다: 이 함수가 틀리는 방향은 언제나
 * 기다리는 쪽이어야 한다 (`sceneFinishWaitLeft`와 같은 규칙 — 손을 뺏지 않는다).
 */
export function sceneWakeWaitLeft(sinceRevealedMs: number, sinceTouchMs: number | null): number {
  const sane = (ms: number) => (typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? ms : 0)

  const watching = SCENE_WAKE_WATCH_MS - sane(sinceRevealedMs)
  const quiet = sinceTouchMs === null ? 0 : SCENE_WAKE_QUIET_MS - sane(sinceTouchMs)

  return Math.max(0, watching, quiet)
}
