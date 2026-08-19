'use client'

import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from 'react'

import { STAGE_VIEWBOX } from '../subjects/tracing'
import type { StagePoint } from '../tracing/centreline'

/**
 * 무대가 아이 손을 받는 방식 — S3와 S4가 나눠 쓰는 한 벌 (play-loop §5.6 · §6.5, 결정 041).
 *
 * 따라 그리기와 색칠은 다른 일을 하지만 **손을 읽는 규칙은 같아야 한다**: 같은 아이가
 * 같은 종이 위에서 같은 자세로 하는 일이라, 팜 리젝션이 한 화면에서만 성립하면 다른
 * 화면에서 손날 자국이 작품에 들어간다. So the ledger lives here, once, and both
 * surfaces get the same three answers — a mark begins, a mark carries on, a mark
 * is let go of.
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
   * 새 종이 — 잡고 있던 포인터도 그리던 자국도 놓는다. `penSeen`은 남는다.
   *
   * The pencil that was seen on the last sheet is the same pencil, and the child
   * holding it still has a palm on the glass (D-48).
   */
  readonly reset: () => void
}

type Ledger = {
  /** 펜슬이 한 번이라도 관측됐는가 (D-48). 되돌아가지 않는다. */
  penSeen: boolean
  /** 지금 그리고 있는 포인터. 두 번째 포인터는 여기서 걸린다 (§5.6 마지막 방어선). */
  activeId: number | null
  activeType: string | null
  /** 이 포인터로 자국이 시작됐는가 — 좌표를 못 읽은 down은 아직 아니다. */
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
  /** 손을 뗐다(또는 무대를 벗어났다). 시작된 자국이 있을 때만 불린다. */
  onEnd: () => void
}): StagePointer {
  const ledger = useRef<Ledger>({
    penSeen: false,
    activeId: null,
    activeType: null,
    opened: false,
  })

  const reset = useCallback(() => {
    ledger.current.activeId = null
    ledger.current.activeType = null
    ledger.current.opened = false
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

  /** 손을 뗀다 — 시작된 자국이 있었으면 거기서 확정된다. */
  const release = () => {
    const opened = ledger.current.opened
    reset()
    if (opened) onEnd()
  }

  /**
   * 팜 리젝션 (§5.6 / D-48, 결정 041).
   *
   * A pen anywhere on the stage retires touch for the rest of the session, and if
   * the palm got there first it is let go of mid-mark so the pencil can draw — a
   * stage locked to the heel of a hand would be a stage that never draws. Until a
   * pen shows up the finger is the pencil, and mouse is always let through so the
   * stage can be looked at on a desktop.
   */
  const observe = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== 'pen' || ledger.current.penSeen) return
    ledger.current.penSeen = true
    if (ledger.current.activeType === 'touch') release()
  }

  const accepts = (event: ReactPointerEvent<SVGSVGElement>): boolean =>
    event.pointerType !== 'touch' || !ledger.current.penSeen

  const carry = (point: StagePoint) => {
    if (ledger.current.opened) {
      onExtend(point)
      return
    }
    ledger.current.opened = true
    onBegin(point)
  }

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    observe(event)
    if (!accepts(event)) return
    if (ledger.current.activeId !== null) return

    ledger.current.activeId = event.pointerId
    ledger.current.activeType = event.pointerType

    const point = toStage(event)
    if (point !== null) carry(point)
  }

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    observe(event)
    if (!accepts(event)) return

    if (ledger.current.activeId !== event.pointerId) {
      /*
       * 무대 밖으로 나갔다 돌아온 손 (§5.6). The pointer was let go of at the
       * edge, so this is a new mark starting where the hand came back in — the
       * two are never bridged, which is the phantom line across the stage the
       * design forbids.
       */
      if (ledger.current.activeId !== null || event.buttons === 0) return
      ledger.current.activeId = event.pointerId
      ledger.current.activeType = event.pointerType
    }

    const point = toStage(event)
    if (point !== null) carry(point)
  }

  const onPointerEnd = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (ledger.current.activeId !== event.pointerId) return
    release()
  }

  return {
    reset,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onPointerLeave: onPointerEnd,
    },
  }
}
