'use client'

import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from 'react'

import { initialHand, readHand, resetHand, type HandSignal, type HandState } from './handPolicy'
import { STAGE_VIEWBOX } from '../subjects/tracing'
import type { StagePoint } from '../tracing/centreline'

/**
 * 무대가 아이 손을 받는 방식 — 그리는 표면 넷이 나눠 쓰는 한 벌 (play-loop §5.6 · §6.5,
 * 결정 041·051, 오너 실기기 관찰 — 잡은 손).
 *
 * 따라 그리기·색칠(S3·S4)과 칠하기·긁기(SF·SR)는 다른 일을 하지만 **손을 읽는 규칙은
 * 같아야 한다**: 같은 아이가 같은 종이 위에서 같은 자세로 하는 일이라, 팜 리젝션이 한
 * 화면에서만 성립하면 다른 화면에서 손날 자국이 작품에 들어가거나 펜이 먹통이 된다.
 * So the ledger lives here, once, and every surface gets the same three answers — a
 * mark begins, a mark carries on, a mark is let go of.
 *
 * **누가 그리는지는 `handPolicy`가 정한다** — 순수 함수라 손바닥 몇 개, 잃어버린 up,
 * 펜 유예 같은 경우를 브라우저 없이 확인할 수 있다. 이 훅은 이벤트를 신호로 바꾸고,
 * 판정을 자국의 시작·이어짐·확정으로 옮길 뿐이다.
 *
 * 장부는 ref다. It never appears in a render, and module-level state would leak
 * between two stages — and between the tests that check palm rejection.
 */

type StageHandlers = {
  onPointerDown: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerMove: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerUp: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerCancel: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerLeave: (event: ReactPointerEvent<SVGSVGElement>) => void
}

export type StagePointer = {
  /** `<svg>`에 그대로 펼친다. */
  readonly handlers: StageHandlers
  /**
   * 새 종이 — 잡고 있던 포인터도, 눌려 있던 손의 장부도, 그리던 자국도 놓는다.
   * 펜을 언제 봤는지는 남는다.
   *
   * The pencil that was seen on the last sheet is the same pencil, and the child
   * holding it still has a palm on the glass (D-48). 하지만 그 펜이 앞 장에서
   * 하던 자국은 이 종이의 것이 아니다 — 새 종이의 첫 자국은 새 pointerdown이다.
   */
  readonly reset: () => void
}

type Ledger = {
  hand: HandState
  /** 그리는 손의 자국이 시작됐는가 — 좌표를 못 읽은 down은 아직 아니다. */
  opened: boolean
}

export function useStagePointer({
  onBegin,
  onExtend,
  onEnd,
}: {
  /** 자국이 시작된다 — 이 점이 첫 점이다. */
  onBegin: (point: StagePoint) => void
  /** 같은 자국이 이어진다. */
  onExtend: (point: StagePoint) => void
  /** 손을 뗐다(또는 무대를 벗어났다, 펜에게 넘겼다). 시작된 자국이 있을 때만 불린다. */
  onEnd: () => void
}): StagePointer {
  const ledger = useRef<Ledger>({ hand: initialHand, opened: false })

  const reset = useCallback(() => {
    /* 새 종이에는 잡고 있던 손도 없다 — 다시 대야 이 종이의 첫 자국이 된다. */
    ledger.current = { hand: resetHand(ledger.current.hand), opened: false }
  }, [])

  /**
   * 클라이언트 좌표 → 무대 viewBox 좌표.
   *
   * The stage is a fixed aspect ratio (globals.css `play-stage-paper`), so the
   * rect is all the transform there is — no `getScreenCTM`, which jsdom does not
   * have and which would cost a matrix per move on the device. A stage with no
   * size yet, or a coordinate that is not a number, yields no point rather than
   * an exception (CLAUDE.md 규칙 4).
   */
  const toStage = (event: ReactPointerEvent<SVGSVGElement>): StagePoint | null => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!(rect.width > 0) || !(rect.height > 0)) return null

    const x = (event.clientX - rect.left) * (STAGE_VIEWBOX.width / rect.width)
    const y = (event.clientY - rect.top) * (STAGE_VIEWBOX.height / rect.height)
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null

    return { x, y }
  }

  /**
   * 이벤트 하나를 정책에 묻고, 판정대로 자국을 다룬다.
   *
   * 시각은 이벤트가 들고 온 것을 쓴다 — 같은 손의 이벤트끼리 같은 시계라 펜 유예를
   * 잴 수 있고, 핸들러가 늦게 돌아도 값이 밀리지 않는다.
   */
  const read = (kind: HandSignal['kind'], event: ReactPointerEvent<SVGSVGElement>) => {
    const verdict = readHand(ledger.current.hand, {
      kind,
      id: event.pointerId,
      type: event.pointerType,
      time: event.timeStamp,
      buttons: event.buttons,
    })
    ledger.current.hand = verdict.state

    if (verdict.release) {
      const opened = ledger.current.opened
      ledger.current.opened = false
      if (opened) onEnd()
    }

    if (!verdict.carry) return
    const point = toStage(event)
    if (point === null) return

    if (ledger.current.opened) {
      onExtend(point)
      return
    }
    ledger.current.opened = true
    onBegin(point)
  }

  return {
    reset,
    handlers: {
      onPointerDown: (event) => read('down', event),
      onPointerMove: (event) => read('move', event),
      /*
       * 손을 뗐거나(up) 브라우저가 가져갔다(cancel). 어느 쪽이든 그 손이 긋던 자국만
       * 그 지점에서 확정되고(무손실), 그 손은 장부에서 빠진다 — 다른 손의 자국도,
       * 다음 pointerdown도 건드리지 않는다.
       */
      onPointerUp: (event) => read('lift', event),
      onPointerCancel: (event) => read('lift', event),
      /* 무대를 벗어났다 — 자국은 거기서 확정되지만 손은 유리 위라 돌아올 수 있다 (§5.6). */
      onPointerLeave: (event) => read('leave', event),
    },
  }
}
