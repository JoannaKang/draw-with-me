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
