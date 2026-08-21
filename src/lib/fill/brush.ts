import { GUIDE_WIDTH } from '../subjects/tracing'

/**
 * 스크래치 붓 (scratch-loop §5.2 — 자국 굵기 · 필압).
 *
 * 단계 1의 종이에는 따라갈 가이드가 없으므로 굵기 W는 더 이상 "밴드를 덮는 굵기"가
 * 아니다. 붓은 그보다 굵고(1.6 W ≈ 16mm), 굵을수록 채움이 빨리 성취로 이어진다
 * (PRD 2장 대근육 — "팔 전체를 크게").
 *
 * 필압은 **아주 좁게** 매핑한다: 1.4 W ~ 1.8 W. 손바닥으로 쥔 펜은 필압을 조절하지
 * 못하므로(PRD 2장 소근육), 넓게 매핑하면 아이가 의도하지 않은 굵기 변화가 나온다.
 * 그리고 **농도는 매핑하지 않는다** — 살짝 눌러도 진하게 나온다. 연한 획은 2세에게
 * "안 칠해졌다"이고 그것이 실패 신호다 (PRD 4.2).
 */

/** 붓 굵기 — 필압을 모를 때의 값이자 매핑의 한가운데 (1.6 W). */
export const BRUSH_WIDTH = GUIDE_WIDTH * 1.6

/** 좁은 매핑의 양 끝. */
export const BRUSH_MIN_WIDTH = GUIDE_WIDTH * 1.4
export const BRUSH_MAX_WIDTH = GUIDE_WIDTH * 1.8

/**
 * 굵기의 한 단 — 0.05 W (무대 단위 5 = 실기기 0.5mm 남짓).
 *
 * 매핑을 계단으로 만드는 것은 렌더 때문이다: 표면은 굵기가 같은 동안 한 획을 한 path로
 * 잇고 굵기가 바뀔 때만 끊으므로, 연속값이면 샘플마다 path가 하나씩 생긴다. 한 단이
 * 손이 알아볼 수 있는 굵기 차이보다 작으면 계단은 보이지 않는다.
 */
const BRUSH_STEP = GUIDE_WIDTH * 0.05

/**
 * 이 접촉의 붓 굵기.
 *
 * 필압을 보고하지 않는 포인터(마우스·필압 없는 터치)는 `pressure`가 0이거나 없다 —
 * 그 손도 1.6 W로 그린다. 압력을 보고하는 브라우저의 기본값 0.5도 정확히 1.6 W다.
 */
export function brushWidth(pressure: number | undefined): number {
  if (typeof pressure !== 'number' || !Number.isFinite(pressure) || pressure <= 0) {
    return BRUSH_WIDTH
  }

  const eased = Math.min(pressure, 1)
  const width = BRUSH_MIN_WIDTH + eased * (BRUSH_MAX_WIDTH - BRUSH_MIN_WIDTH)
  return Math.round(width / BRUSH_STEP) * BRUSH_STEP
}
