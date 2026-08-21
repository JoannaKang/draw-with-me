/**
 * 드러남의 임계, 시간과 함께 (scratch-loop §6.1).
 *
 * | t (첫 자국부터)  | a(t) 실루엣 안 | b(t) 종이 전체 |
 * | 0 ~ 60초         | 60%            | 40%            |
 * | 60 ~ 180초       | 60% → 30% 선형 | 40% → 20% 선형 |
 * | 180초 ~          | 30%            | 20%            |
 *
 * **왜 내려오는가**: 고정 임계는 반드시 어떤 아이에게 막다른 길이 된다 — 손이 느리거나,
 * 작은 원만 그리거나, 한 자리만 문지르는 아이. 내려오는 임계는 **보이지 않는 관대함**이라
 * 재촉이 아니다(결정 024 / D-31이 금지한 것은 보이는 신호다). 최장 3분이면 공개가 온다.
 *
 * `activeMs`는 **활동 시간**이다 — 첫 자국부터 재고, 일시정지 중에는 멈춘다(§9.4).
 * 무엇을 활동으로 셀지는 호출자가 정한다: 이 함수는 시계를 갖지 않는다.
 */

const HOLD_MS = 60_000
const FLOOR_MS = 180_000

const OPENING = { inside: 0.6, overall: 0.4 } as const
const FLOOR = { inside: 0.3, overall: 0.2 } as const

export type RevealThreshold = { readonly inside: number; readonly overall: number }

export function revealThreshold(activeMs: number): RevealThreshold {
  if (typeof activeMs !== 'number' || !Number.isFinite(activeMs) || activeMs <= HOLD_MS) {
    return { ...OPENING }
  }
  if (activeMs >= FLOOR_MS) return { ...FLOOR }

  const along = (activeMs - HOLD_MS) / (FLOOR_MS - HOLD_MS)
  return {
    inside: OPENING.inside + along * (FLOOR.inside - OPENING.inside),
    overall: OPENING.overall + along * (FLOOR.overall - OPENING.overall),
  }
}
