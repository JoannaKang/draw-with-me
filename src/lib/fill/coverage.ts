import { BRUSH_WIDTH } from './brush'
import { pointInPolygon, regionPolygon } from '../paint/regions'
import { STAGE_VIEWBOX } from '../subjects/tracing'
import { distanceToSegment, type StagePoint } from '../tracing/centreline'

/**
 * 채움 집계 — 순수 (scratch-loop §6.1).
 *
 * 공개가 언제 오는가를 정하는 두 수를 만든다: **A**(실루엣 안 셀 중 닿은 비율)와
 * **B**(종이 전체 셀 중 닿은 비율). 임계와의 비교는 여기서 하지 않는다 — 이 객체는
 * 재는 일만 하고, 언제 드러나는가는 `reveal.ts`의 스케줄과 호출자의 시계가 정한다.
 *
 * **면적을 재지 않는다.** 무대를 격자로 나누고 "이 셀에 자국이 닿았는가"만 센다.
 * 관대함이 정밀도보다 앞서기 때문이다(PRD 4.2): 한 셀을 스치기만 해도 칠한 것으로
 * 세면 임계는 아이 쪽으로 기울고, 그것이 이 놀이가 원하는 오차 방향이다.
 *
 * 판정 엔진(`judgement.ts`)과 같은 성격의 물건이다 — DOM도 캔버스도 읽지 않고,
 * jsdom·워커·아이패드에서 같은 답을 내고, 테스트가 좌표를 손으로 셀 수 있다.
 *
 * 아무것도 던지지 않는다: 읽히지 않는 실루엣 path는 폴리곤이 없는 실루엣이고,
 * 그런 종이에서는 A가 언제나 0이며 B는 그대로 동작한다 (CLAUDE.md 규칙 4).
 */

/** 0..1 두 수 — 실루엣 안, 종이 전체 (§6.1의 A · B). */
export type FillProgress = { readonly inside: number; readonly overall: number }

export type FillTally = {
  /** 자국이 이만큼 지나갔다 — 지나간 셀을 마킹하고 그 자리의 집계를 돌려준다. */
  extend: (from: StagePoint, to: StagePoint, radius: number) => FillProgress
  /** 지금까지의 집계. */
  progress: () => FillProgress
}

/**
 * 셀 한 변의 상한 — 자국 굵기의 1/3 (§6.1 "셀 크기는 자국 굵기의 1/3 이하를 권한다").
 *
 * 셀이 붓보다 크면 한 번 스친 자국이 붓보다 넓은 면적을 칠한 것으로 세어지고, 그러면
 * 관대함이 아니라 거짓이 된다 — 몇 획만 그은 종이가 공개에 닿는다.
 */
export const MAX_CELL_SIZE = BRUSH_WIDTH / 3

/** 셀은 무대 단위 1보다 작아질 이유가 없다 — 그 아래는 격자가 아니라 픽셀이다. */
const MIN_CELL_SIZE = 1

function cellOf(asked: number | undefined): number {
  if (typeof asked !== 'number' || !Number.isFinite(asked) || asked <= 0) return MAX_CELL_SIZE
  return Math.min(Math.max(asked, MIN_CELL_SIZE), MAX_CELL_SIZE)
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high)

export function createFillTally(silhouettePath: string, cellSize?: number): FillTally {
  const cell = cellOf(cellSize)
  const cols = Math.ceil(STAGE_VIEWBOX.width / cell)
  const rows = Math.ceil(STAGE_VIEWBOX.height / cell)
  const total = cols * rows

  /* 셀 하나당 1바이트. 닿았는가(1)와 실루엣 안인가(2)를 같은 칸에 둔다. */
  const TOUCHED = 1
  const INSIDE = 2
  const grid = new Uint8Array(total)

  const polygon = regionPolygon(silhouettePath)
  let insideTotal = 0
  if (polygon.length >= 3) {
    for (let index = 0; index < total; index += 1) {
      const centre = {
        x: ((index % cols) + 0.5) * cell,
        y: (Math.floor(index / cols) + 0.5) * cell,
      }
      if (!pointInPolygon(centre, polygon)) continue
      grid[index] = INSIDE
      insideTotal += 1
    }
  }

  let touched = 0
  let insideTouched = 0

  const progress = (): FillProgress => ({
    inside: insideTotal === 0 ? 0 : insideTouched / insideTotal,
    overall: total === 0 ? 0 : touched / total,
  })

  const mark = (col: number, row: number) => {
    if (col < 0 || col >= cols || row < 0 || row >= rows) return

    const index = row * cols + col
    if ((grid[index] & TOUCHED) !== 0) return

    grid[index] |= TOUCHED
    touched += 1
    if ((grid[index] & INSIDE) !== 0) insideTouched += 1
  }

  /** 이 점이 떨어진 셀. 무대 밖 좌표는 종이 위가 아니라 아무 셀도 아니다. */
  const markPoint = (point: StagePoint) => {
    if (point.x < 0 || point.x >= STAGE_VIEWBOX.width) return
    if (point.y < 0 || point.y >= STAGE_VIEWBOX.height) return
    mark(Math.floor(point.x / cell), Math.floor(point.y / cell))
  }

  const readable = (point: StagePoint) =>
    point !== null &&
    typeof point === 'object' &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y)

  const extend = (from: StagePoint, to: StagePoint, radius: number): FillProgress => {
    if (!readable(from) || !readable(to)) return progress()

    const reach = Number.isFinite(radius) && radius > 0 ? radius : 0

    /*
     * 붓이 지나간 자리 = 두 점을 잇는 캡슐. 중심이 그 안에 든 셀을 마킹한다.
     *
     * 경계상자 안만 본다 — 무대 전체를 도는 것과 답이 같고(캡슐 밖 셀은 언제나
     * 거리 검사를 통과하지 못한다), 손이 한 번 움직인 거리는 언제나 붓 몇 개
     * 폭이라 move 하나가 훑는 셀은 수십 개다.
     */
    const low = {
      col: clamp(Math.floor((Math.min(from.x, to.x) - reach) / cell), 0, cols - 1),
      row: clamp(Math.floor((Math.min(from.y, to.y) - reach) / cell), 0, rows - 1),
    }
    const high = {
      col: clamp(Math.floor((Math.max(from.x, to.x) + reach) / cell), 0, cols - 1),
      row: clamp(Math.floor((Math.max(from.y, to.y) + reach) / cell), 0, rows - 1),
    }

    for (let row = low.row; row <= high.row; row += 1) {
      for (let col = low.col; col <= high.col; col += 1) {
        const centre = { x: (col + 0.5) * cell, y: (row + 0.5) * cell }
        if (distanceToSegment(centre, from, to) <= reach) mark(col, row)
      }
    }

    /*
     * 붓이 셀 중심 어느 것에도 닿지 않을 만큼 가늘어도(반경 0의 톡 치기) 자국은
     * 남았다. 자국이 있는데 집계가 0이면 아이가 한 일이 없던 일이 된다 — 그래서
     * 두 끝점이 떨어진 셀은 언제나 함께 마킹한다.
     */
    markPoint(from)
    markPoint(to)

    return progress()
  }

  return { extend, progress }
}
