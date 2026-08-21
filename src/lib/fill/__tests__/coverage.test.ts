import { describe, expect, it } from 'vitest'

import { MAX_CELL_SIZE, createFillTally } from '../coverage'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 채움 집계 (scratch-loop §6.1).
 *
 * 무대를 격자로 나누고 "이 셀에 자국이 닿았는가"만 센다. 정확한 면적이 아니라
 * 관대한 근사이고(PRD 4.2), 순수 함수라 좌표를 손으로 계산해 확인할 수 있다.
 */

/** 셀 50 × 50 → 38 × 20 = 760칸. 아래 기대값은 전부 이 격자에서 손으로 센 것이다. */
const CELL = 50
const COLS = STAGE_VIEWBOX.width / CELL
const ROWS = STAGE_VIEWBOX.height / CELL
const TOTAL = COLS * ROWS

/** 무대 왼쪽 절반을 덮는 사각 실루엣 — path는 `M`과 `C`만 읽힌다(samplePath). */
const boxPath = (x0: number, y0: number, x1: number, y1: number) =>
  [
    `M ${x0} ${y0}`,
    `C ${x0} ${y0} ${x1} ${y0} ${x1} ${y0}`,
    `C ${x1} ${y0} ${x1} ${y1} ${x1} ${y1}`,
    `C ${x1} ${y1} ${x0} ${y1} ${x0} ${y1}`,
    `C ${x0} ${y1} ${x0} ${y0} ${x0} ${y0}`,
  ].join(' ')

/** 셀 중심 x = 25 ~ 925가 안, 975부터가 밖 — 안쪽 열 19개 × 20행 = 380칸. */
const LEFT_HALF = boxPath(0, 0, 950, 1000)
const INSIDE_CELLS = 19 * ROWS

describe('createFillTally', () => {
  it('starts at nothing on both counts', () => {
    const tally = createFillTally(LEFT_HALF, CELL)

    expect(tally.progress()).toEqual({ inside: 0, overall: 0 })
  })

  it('marks the cells a stroke went through, and only those', () => {
    const tally = createFillTally(LEFT_HALF, CELL)

    // y = 25는 첫 행 셀 중심의 높이 그대로 — 지나간 다섯 칸만 닿는다.
    const progress = tally.extend({ x: 25, y: 25 }, { x: 225, y: 25 }, 0)

    expect(progress.overall).toBeCloseTo(5 / TOTAL, 10)
  })

  it('does not count a cell twice, however often it is painted over', () => {
    const tally = createFillTally(LEFT_HALF, CELL)

    tally.extend({ x: 25, y: 25 }, { x: 225, y: 25 }, 0)
    tally.extend({ x: 225, y: 25 }, { x: 25, y: 25 }, 0)
    tally.extend({ x: 25, y: 25 }, { x: 25, y: 25 }, 0)

    expect(tally.progress().overall).toBeCloseTo(5 / TOTAL, 10)
  })

  it('spreads with the brush — a thicker brush reaches more cells', () => {
    const thin = createFillTally(LEFT_HALF, CELL)
    const thick = createFillTally(LEFT_HALF, CELL)

    const from = { x: 425, y: 425 }
    thin.extend(from, from, 0)
    /* 반경 60 — 중심에서 50 떨어진 이웃 넷은 닿고, 대각선 70.7은 닿지 않는다. */
    thick.extend(from, from, 60)

    expect(thin.progress().overall).toBeCloseTo(1 / TOTAL, 10)
    expect(thick.progress().overall).toBeCloseTo(5 / TOTAL, 10)
  })

  it('counts inside only where the silhouette is', () => {
    const tally = createFillTally(LEFT_HALF, CELL)

    const inside = tally.extend({ x: 25, y: 25 }, { x: 25, y: 25 }, 0)
    expect(inside.inside).toBeCloseTo(1 / INSIDE_CELLS, 10)
    expect(inside.overall).toBeCloseTo(1 / TOTAL, 10)

    // 실루엣 밖 — 종이는 채워지지만 소재는 한 칸도 드러나지 않는다.
    const outside = tally.extend({ x: 1475, y: 525 }, { x: 1475, y: 525 }, 0)
    expect(outside.inside).toBeCloseTo(1 / INSIDE_CELLS, 10)
    expect(outside.overall).toBeCloseTo(2 / TOTAL, 10)
  })

  it('keeps painting when the silhouette path cannot be read — inside simply stays 0', () => {
    const tally = createFillTally('허수아비', CELL)

    const progress = tally.extend({ x: 25, y: 25 }, { x: 225, y: 25 }, 0)

    expect(progress.inside).toBe(0)
    expect(progress.overall).toBeCloseTo(5 / TOTAL, 10)
  })

  it('caps the cell at a third of the brush, whatever it is asked for', () => {
    const asked = createFillTally(LEFT_HALF, 5000)
    const capped = createFillTally(LEFT_HALF, MAX_CELL_SIZE)

    const from = { x: 300, y: 300 }
    const to = { x: 900, y: 700 }

    expect(asked.extend(from, to, 80)).toEqual(capped.extend(from, to, 80))
    expect(asked.progress().overall).toBeGreaterThan(0)
    expect(asked.progress().overall).toBeLessThan(1)
  })

  it('falls back to the capped cell when asked for nonsense', () => {
    const nonsense = createFillTally(LEFT_HALF, Number.NaN)
    const capped = createFillTally(LEFT_HALF, MAX_CELL_SIZE)

    const from = { x: 300, y: 300 }
    const to = { x: 900, y: 700 }

    expect(nonsense.extend(from, to, 80)).toEqual(capped.extend(from, to, 80))
  })

  it('ignores a sample it cannot place rather than throwing', () => {
    const tally = createFillTally(LEFT_HALF, CELL)

    tally.extend({ x: 25, y: 25 }, { x: 25, y: 25 }, 0)
    tally.extend({ x: Number.NaN, y: 25 }, { x: 225, y: 25 }, 10)

    expect(tally.progress().overall).toBeCloseTo(1 / TOTAL, 10)
  })

  it('reaches 1 on both counts when the whole stage is swept', () => {
    const tally = createFillTally(LEFT_HALF, CELL)

    for (let y = 25; y < STAGE_VIEWBOX.height; y += CELL) {
      tally.extend({ x: 25, y }, { x: STAGE_VIEWBOX.width - 25, y }, 0)
    }

    expect(tally.progress()).toEqual({ inside: 1, overall: 1 })
  })
})
