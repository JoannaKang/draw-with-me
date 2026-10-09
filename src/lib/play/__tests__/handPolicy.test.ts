import { describe, expect, it } from 'vitest'

import {
  PEN_GRACE_MS,
  initialHand,
  readHand,
  resetHand,
  type HandSignal,
  type HandState,
  type HandVerdict,
} from '../handPolicy'

/**
 * 손 읽기 정책 — 순수 함수 (오너 실기기 관찰: 잡은 손이 캔버스 밖을 짚은 뒤 펜이 무효).
 *
 * 신호를 차례로 흘려 넣고 마지막 판정과 상태를 본다. 시간은 신호가 들고 온다.
 */
function run(signals: readonly HandSignal[], from: HandState = initialHand): HandVerdict[] {
  const verdicts: HandVerdict[] = []
  let state = from
  for (const signal of signals) {
    const verdict = readHand(state, signal)
    verdicts.push(verdict)
    state = verdict.state
  }
  return verdicts
}

const last = (verdicts: readonly HandVerdict[]) => verdicts[verdicts.length - 1]

const pen = (kind: HandSignal['kind'], id: number, time: number, buttons = 1): HandSignal => ({
  kind,
  id,
  type: 'pen',
  time,
  buttons,
})

const touch = (kind: HandSignal['kind'], id: number, time: number, buttons = 1): HandSignal => ({
  kind,
  id,
  type: 'touch',
  time,
  buttons,
})

const mouse = (kind: HandSignal['kind'], id: number, time: number, buttons = 1): HandSignal => ({
  kind,
  id,
  type: 'mouse',
  time,
  buttons,
})

describe('펜은 언제나 이긴다', () => {
  it('starts a mark on a pen down with nothing else on the glass', () => {
    const verdict = last(run([pen('down', 1, 0)]))
    expect(verdict).toMatchObject({ release: false, carry: true })
    expect(verdict.state.drawing).toBe(1)
  })

  it('takes the stage from a touch that is drawing, closing that mark first', () => {
    const verdicts = run([touch('down', 7, 0), touch('move', 7, 10), pen('down', 1, 20)])
    expect(last(verdicts)).toMatchObject({ release: true, carry: true })
    expect(last(verdicts).state.drawing).toBe(1)
  })

  it('starts a new mark even when an older pen never said it lifted (잃어버린 up)', () => {
    // 펜 1의 up이 표면에 오지 않았다 — 그래도 다음 펜 down은 언제나 새 획이다.
    const verdicts = run([pen('down', 1, 0), pen('move', 1, 10), pen('down', 2, 2000)])
    expect(last(verdicts)).toMatchObject({ release: true, carry: true })
    expect(last(verdicts).state.drawing).toBe(2)
  })

  it('draws with the pen however many palms are resting on the paper', () => {
    const verdicts = run([
      touch('down', 7, 0),
      touch('down', 8, 5),
      touch('down', 9, 10),
      pen('down', 1, 20),
      pen('move', 1, 30),
      touch('move', 7, 31),
      touch('move', 8, 32),
      touch('move', 9, 33),
      pen('move', 1, 40),
    ])
    expect(last(verdicts)).toMatchObject({ release: false, carry: true })
    expect(last(verdicts).state.drawing).toBe(1)
    // 펜이 그리는 동안 손바닥들의 move는 아무것도 하지 않는다.
    expect(verdicts.slice(5, 8).every((v) => !v.release && !v.carry)).toBe(true)
  })

  it('is not taken over by a mouse either', () => {
    const verdict = last(run([pen('down', 1, 0), mouse('down', 2, 10)]))
    expect(verdict).toMatchObject({ release: false, carry: false })
    expect(verdict.state.drawing).toBe(1)
  })

  it('wins on the way back in as well — a pen re-entering takes it from a finger', () => {
    const verdicts = run([
      pen('down', 1, 0),
      pen('leave', 1, 10),
      // 펜은 무대 밖 유리 위에 있다 — 표면은 그 사이 아무것도 못 본다.
      touch('down', 7, 2000),
      touch('move', 7, 2010),
      pen('move', 1, 2020),
    ])
    expect(last(verdicts)).toMatchObject({ release: true, carry: true })
    expect(last(verdicts).state.drawing).toBe(1)
  })
})

describe('손바닥은 아무것도 하지 않는다', () => {
  it('ignores a touch down while the pen is drawing — no mark, nothing released', () => {
    const verdicts = run([pen('down', 1, 0), pen('move', 1, 2000), touch('down', 7, 2600)])
    // 펜이 가만히 있어 마지막 펜 이벤트가 600ms 전이어도, 펜이 그리고 있는 동안은 펜의 것이다.
    expect(last(verdicts)).toMatchObject({ release: false, carry: false })
    expect(last(verdicts).state.drawing).toBe(1)
  })

  it(`ignores a touch down within ${PEN_GRACE_MS}ms of the last pen event`, () => {
    const verdict = last(run([pen('down', 1, 0), pen('lift', 1, 100), touch('down', 7, 100 + PEN_GRACE_MS - 1)]))
    expect(verdict).toMatchObject({ release: false, carry: false })
    expect(verdict.state.drawing).toBeNull()
  })

  it('keeps that palm inert for as long as it stays down, even after the grace runs out', () => {
    const verdicts = run([
      pen('down', 1, 0),
      pen('lift', 1, 100),
      touch('down', 7, 200),
      touch('move', 7, 5000),
      touch('leave', 7, 5100),
      touch('move', 7, 5200),
    ])
    expect(verdicts.slice(2).every((v) => !v.release && !v.carry)).toBe(true)
    expect(last(verdicts).state.drawing).toBeNull()
  })

  it('does not let a palm that the pen took over come back once the pen lifts', () => {
    const verdicts = run([
      touch('down', 7, 0),
      touch('move', 7, 10),
      pen('down', 1, 20),
      pen('lift', 1, 30),
      touch('move', 7, 5000),
    ])
    expect(last(verdicts)).toMatchObject({ release: false, carry: false })
  })

  it('counts a hovering pen as a pen event (hover is the pen about to land)', () => {
    const verdict = last(run([pen('move', 1, 1000, 0), touch('down', 7, 1200)]))
    expect(verdict).toMatchObject({ release: false, carry: false })
  })
})

describe('손가락만으로도 논다 (무실패)', () => {
  it('draws with a finger when no pen has been seen', () => {
    const verdicts = run([touch('down', 7, 0), touch('move', 7, 10)])
    expect(verdicts[0]).toMatchObject({ release: false, carry: true })
    expect(verdicts[1]).toMatchObject({ release: false, carry: true })
  })

  it(`draws with a finger again once the pen has been away for ${PEN_GRACE_MS}ms`, () => {
    const verdict = last(run([pen('down', 1, 0), pen('lift', 1, 100), touch('down', 7, 100 + PEN_GRACE_MS)]))
    expect(verdict).toMatchObject({ release: false, carry: true })
    expect(verdict.state.drawing).toBe(7)
  })

  it('lets the newest finger draw — a resting hand never locks the paper', () => {
    // 먼저 얹힌 손이 자리를 차지하면, 그 손이 떨어질 때까지 아무도 못 그린다.
    const verdicts = run([touch('down', 7, 0), touch('down', 8, 50), touch('move', 8, 60), touch('move', 7, 70)])
    expect(verdicts[1]).toMatchObject({ release: true, carry: true })
    expect(verdicts[2]).toMatchObject({ release: false, carry: true })
    expect(verdicts[3]).toMatchObject({ release: false, carry: false })
    expect(last(verdicts).state.drawing).toBe(8)
  })
})

describe('pointercancel은 그 획만 곱게 끝낸다', () => {
  it('closes the mark of the cancelled pointer and nothing else', () => {
    const verdicts = run([pen('down', 1, 0), pen('move', 1, 10), pen('lift', 1, 20)])
    expect(last(verdicts)).toMatchObject({ release: true, carry: false })
    expect(last(verdicts).state.drawing).toBeNull()
  })

  it('leaves the drawing hand alone when some other pointer is cancelled', () => {
    const verdict = last(run([touch('down', 7, 0), pen('down', 1, 10), touch('lift', 7, 20)]))
    expect(verdict).toMatchObject({ release: false, carry: false })
    expect(verdict.state.drawing).toBe(1)
  })

  it('starts the next pen down cleanly', () => {
    const verdict = last(run([pen('down', 1, 0), pen('lift', 1, 10), pen('down', 2, 20)]))
    expect(verdict).toMatchObject({ release: false, carry: true })
    expect(verdict.state.drawing).toBe(2)
  })

  it('forgets a lifted pointer — it cannot come back without a new down (결정 051)', () => {
    const verdict = last(run([pen('down', 1, 0), pen('lift', 1, 10), pen('move', 1, 20)]))
    expect(verdict).toMatchObject({ release: false, carry: false })
  })
})

describe('무대 밖 — 끊기고, 돌아오면 새 자국', () => {
  it('lets go at the edge and keeps the hand on the books', () => {
    const verdicts = run([pen('down', 1, 0), pen('leave', 1, 10), pen('move', 1, 20)])
    expect(verdicts[1]).toMatchObject({ release: true, carry: false })
    expect(verdicts[2]).toMatchObject({ release: false, carry: true })
    expect(verdicts[2].state.drawing).toBe(1)
  })

  it('does not pick up a hover coming back in', () => {
    const verdict = last(run([pen('down', 1, 0), pen('leave', 1, 10), pen('move', 1, 20, 0)]))
    expect(verdict).toMatchObject({ release: false, carry: false })
  })

  it('never adopts a pointer that was pressed before this paper (결정 051)', () => {
    const verdict = last(run([pen('move', 1, 0), touch('move', 7, 5000)]))
    expect(verdict).toMatchObject({ release: false, carry: false })
  })

  it('does not let a finger steal the paper by moving in — only a down takes over', () => {
    const verdict = last(
      run([touch('down', 7, 0), touch('leave', 7, 10), touch('down', 8, 20), touch('move', 7, 30)]),
    )
    expect(verdict).toMatchObject({ release: false, carry: false })
    expect(verdict.state.drawing).toBe(8)
  })
})

describe('새 종이', () => {
  it('forgets every pressed hand but remembers when the pen was last seen', () => {
    const [, verdict] = run([pen('down', 1, 0), touch('down', 7, 10)])
    const fresh = resetHand(verdict.state)
    expect(fresh.drawing).toBeNull()
    expect(fresh.pressed.size).toBe(0)
    // 펜이 방금 있었으므로 새 종이 위 손바닥도 아직 펜의 유예 안이다.
    expect(readHand(fresh, touch('down', 8, 100))).toMatchObject({ release: false, carry: false })
  })
})
