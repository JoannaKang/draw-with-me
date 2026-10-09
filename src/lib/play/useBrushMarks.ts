'use client'

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import { useStagePointer, type StagePointer } from './useStagePointer'
import { lineTo, moveTo } from '@/components/play/crayonMarks'
import { brushWidth } from '@/lib/fill/brush'
import type { PadColour } from '@/lib/paint/palette'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * 붓 자국을 쌓는 손 (scratch-loop §5.2 · scene-reveal §4.2).
 *
 * **두 종이가 같은 손을 쓴다.** 칠하기(SF)와 긁기(SR)에서 아이가 하는 일은 화면 위에서
 * 다르게 보이지만 — 한쪽은 색을 남기고 한쪽은 덮개를 벗긴다 — 손이 하는 일은 글자
 * 그대로 같다: 지나간 자리에 굵기 1.6W의 자국 하나가 남고, 필압이 갈리면 거기서 끊기고,
 * 무대 밖으로 나가면 끊기고 돌아오면 새 자국이다 (§4.2 표 전체가 "붓 규격을 그대로
 * 물려받는다"고 적은 것이 이 뜻이다).
 *
 * 그래서 그 손을 한 곳에 둔다. 표면 둘이 각자 손을 들면 한쪽만 고쳐진 날 두 종이의
 * 자국이 서로 다른 물건이 되고, 그러면 아이가 모드마다 다른 손을 배워야 한다.
 *
 * 손을 읽는 규칙은 S3·S4와 같은 한 벌이다 (`useStagePointer` → `handPolicy`) — 펜은
 * 언제나 이기고 펜 곁의 손바닥은 아무것도 하지 않는 팜 리젝션(결정 041 · 결정 074),
 * 마운트 시점에 이미 눌려 있던 포인터 무시(결정 051), 무대 밖 끊김.
 */

/**
 * 종이에 남은 붓 자국 하나 — 색과 굵기까지 (§5.2 · §11.1 겹 ①).
 *
 * 작품에 남는 것이 이것이다. **어디를 지나갔는지로 나누어 담지 않는다** — 안팎도,
 * 주인공 위인지도 형상이 정하는 파생값이고, 자산이 다듬어지면 같은 자국의 답이 달라진다.
 * 아이가 남긴 것은 자국 그 자체다 (§11.1 · PRD 4.7).
 */
export type ScratchMark = {
  readonly d: string
  readonly colour: PadColour
  readonly width: number
}

type Marks = {
  readonly committed: readonly ScratchMark[]
  /** 지금 긋고 있는 자국. 굵기가 바뀌면 여기서 끊기고 다음 자국이 이어 간다. */
  readonly live: ScratchMark | null
}

/** 긋는 중인 자국의 원본 — 이벤트가 렌더보다 빠르므로 ref다. */
type Pen = {
  d: string
  colour: PadColour
  width: number
  /** 마지막 점 — 굵기가 바뀌어 자국이 갈릴 때 새 자국이 여기서 시작한다. */
  last: StagePoint
}

export type BrushMarks = {
  /** 지금까지의 자국 전부 — 긋고 있는 것까지 (§11.1). */
  readonly marks: readonly ScratchMark[]
  /** 표면 `<svg>`에 그대로 펼치는 포인터 핸들러 한 벌. */
  readonly handlers: StagePointer['handlers']
}

export function useBrushMarks({
  colour,
  onSweep,
  onMarks,
}: {
  /** 지금 집혀 있는 패드. 이 자국의 색이다 — 색 이력이 아니라 **획별 색**이다 (C3). */
  colour: PadColour
  /**
   * 붓이 이만큼 지나갔다 — 집계에게 (§5.1).
   *
   * 샘플마다 불린다. 화면에 보이는 것은 아무것도 바꾸지 않는다: 얼마나 열렸는지는
   * 아이도 보호자도 볼 일이 없고(F6), 이 콜백은 마무리 시점을 정하는 쪽으로만 흐른다.
   */
  onSweep?: (from: StagePoint, to: StagePoint, radius: number) => void
  /**
   * 종이 위 자국 전부 — 바뀔 때마다 (§11.1 겹 ①).
   *
   * 그리는 중인 자국도 함께 간다: 손이 아직 닿아 있는 채로 모서리를 톡 친 아이도 그
   * 자국을 가지고 간다.
   */
  onMarks?: (marks: readonly ScratchMark[]) => void
}): BrushMarks {
  const [marks, setMarks] = useState<Marks>({ committed: [], live: null })
  const pen = useRef<Pen | null>(null)

  /**
   * 방금 들어온 접촉의 필압.
   *
   * `useStagePointer`는 좌표만 넘긴다 — 여러 화면이 나눠 쓰는 장부라 한 화면의 붓 사정이
   * 그 안에 들어가면 안 된다. 그래서 필압은 이벤트가 지나가는 길에 여기 담아 두고,
   * 자국을 만들 때 읽는다. 훅은 그대로다.
   */
  const pressure = useRef<number | undefined>(undefined)

  /** 긋던 자국을 그 자리에서 확정한다. 손을 뗄 때도, 굵기가 갈릴 때도 같은 일이다. */
  const commit = () => {
    pen.current = null
    setMarks((current) =>
      current.live === null
        ? current
        : { committed: [...current.committed, current.live], live: null },
    )
  }

  const open = (point: StagePoint, width: number) => {
    const live: ScratchMark = { d: moveTo(point), colour, width }
    pen.current = { ...live, last: point }
    setMarks((current) => ({
      committed: current.live === null ? current.committed : [...current.committed, current.live],
      live,
    }))
  }

  const begin = (point: StagePoint) => {
    const width = brushWidth(pressure.current)
    open(point, width)
    /* 톡 친 자리에도 자국이 남는다 — 집계도 그 자리를 본다 (§4.2 조작). */
    onSweep?.(point, point, width / 2)
  }

  const extend = (point: StagePoint) => {
    const carrying = pen.current
    if (carrying === null) {
      begin(point)
      return
    }

    const width = brushWidth(pressure.current)
    const from = carrying.last

    if (width !== carrying.width) {
      /*
       * 필압이 실제로 달라졌다. 자국을 끊고 앞 자국이 끝난 자리에서 새 굵기로 이어
       * 간다 — 한 path에 굵기는 하나뿐이고, 샘플마다 path를 만들면 15분 뒤 종이가
       * 수천 개의 조각이 된다. 계단의 한 단은 0.05 W라 손에는 이어진 한 획이다.
       */
      const d = moveTo(from) + lineTo(point)
      const live: ScratchMark = { d, colour: carrying.colour, width }
      pen.current = { ...live, last: point }
      setMarks((current) => ({
        committed:
          current.live === null ? current.committed : [...current.committed, current.live],
        live,
      }))
    } else {
      const d = carrying.d + lineTo(point)
      pen.current = { ...carrying, d, last: point }
      setMarks((current) =>
        current.live === null ? current : { ...current, live: { ...current.live, d } },
      )
    }

    onSweep?.(from, point, width / 2)
  }

  const pointer = useStagePointer({ onBegin: begin, onExtend: extend, onEnd: commit })

  /** 인계 콜백은 ref로 든다 — 부모의 렌더 횟수가 이 보고의 박자가 되지 않게 (S4와 같다). */
  const report = useRef(onMarks)
  useEffect(() => {
    report.current = onMarks
  }, [onMarks])

  useEffect(() => {
    report.current?.(marks.live === null ? marks.committed : [...marks.committed, marks.live])
  }, [marks])

  return {
    marks: marks.live === null ? marks.committed : [...marks.committed, marks.live],
    handlers: {
      ...pointer.handlers,
      /* 이벤트가 훅에 닿기 전에 필압만 걷어 둔다. 훅이 보는 이벤트는 그대로다. */
      onPointerDown: (event: ReactPointerEvent<SVGSVGElement>) => {
        pressure.current = typeof event.pressure === 'number' ? event.pressure : undefined
        pointer.handlers.onPointerDown(event)
      },
      onPointerMove: (event: ReactPointerEvent<SVGSVGElement>) => {
        pressure.current = typeof event.pressure === 'number' ? event.pressure : undefined
        pointer.handlers.onPointerMove(event)
      },
    },
  }
}
