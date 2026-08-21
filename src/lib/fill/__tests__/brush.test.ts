import { describe, expect, it } from 'vitest'

import { BRUSH_MAX_WIDTH, BRUSH_MIN_WIDTH, BRUSH_WIDTH, brushWidth } from '../brush'
import { GUIDE_WIDTH } from '@/lib/subjects/tracing'

/**
 * 붓 굵기와 필압 (scratch-loop §5.2).
 *
 * 매핑이 좁다는 것과 최소 농도가 보장된다는 것을 수로 확인한다 — 연하게 나오는 획은
 * "안 칠해졌다"로 읽히고, 그것이 이 설계가 금지하는 실패 신호다.
 */
describe('brushWidth', () => {
  it('is 1.6 W at rest — the width of the brush with nothing said about pressure', () => {
    expect(BRUSH_WIDTH).toBe(GUIDE_WIDTH * 1.6)
    expect(BRUSH_MIN_WIDTH).toBe(GUIDE_WIDTH * 1.4)
    expect(BRUSH_MAX_WIDTH).toBe(GUIDE_WIDTH * 1.8)
  })

  it('falls back to 1.6 W when the pointer reports no pressure', () => {
    expect(brushWidth(undefined)).toBe(BRUSH_WIDTH)
    expect(brushWidth(0)).toBe(BRUSH_WIDTH)
    expect(brushWidth(Number.NaN)).toBe(BRUSH_WIDTH)
  })

  it('maps pressure into 1.4 W ~ 1.8 W and no wider', () => {
    expect(brushWidth(0.001)).toBeCloseTo(BRUSH_MIN_WIDTH, 6)
    expect(brushWidth(0.5)).toBeCloseTo(BRUSH_WIDTH, 6)
    expect(brushWidth(1)).toBeCloseTo(BRUSH_MAX_WIDTH, 6)
  })

  it('clamps pressure outside 0..1 rather than drawing a hair or a slab', () => {
    expect(brushWidth(-4)).toBe(BRUSH_WIDTH)
    expect(brushWidth(9)).toBe(BRUSH_MAX_WIDTH)
  })

  it('rises with pressure', () => {
    expect(brushWidth(0.2)).toBeLessThan(brushWidth(0.8))
  })
})
