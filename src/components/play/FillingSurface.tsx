'use client'

import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import { lineTo, moveTo } from './crayonMarks'
import { brushWidth } from '@/lib/fill/brush'
import { useStagePointer } from '@/lib/play/useStagePointer'
import { crayonVar, type PadColour } from '@/lib/paint/palette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * SF 칠하기 표면 — 빈 종이와 아이의 손 사이 (scratch-loop §5.2 · §5.5).
 *
 * 단계 1의 종이에는 **영역이 없다.** 칠할 칸도, 따라갈 밴드도, 안팎의 판정도 없고,
 * 아이의 자국은 어디에 있든 같은 종류의 자국이다 — 그래서 이 표면이 하는 일은 하나다:
 * 손이 지나간 자리에 붓 자국을 남기고, 그 자국이 어디를 지나갔는지 집계에 알린다.
 *
 * **연출이 없다.** 반짝임도, 소리도, 펄스도, 진행 표시도 없다 (§5.5). 자국이 남는
 * 것이 반응의 전부이고, "얼마나 칠했나"를 암시하는 신호는 진행 표시가 되어 이 놀이가
 * 금지한 자리에 선다.
 *
 * 손을 읽는 규칙은 S3·S4와 같은 한 벌이다 (`useStagePointer`) — 팜 리젝션(결정 041),
 * 마운트 시점에 이미 눌려 있던 포인터 무시(결정 051), 무대 밖에서 끊고 돌아오면 새 자국
 * (§5.2 종이 밖). 같은 아이가 같은 자세로 하는 일이라 화면마다 다를 이유가 없다.
 */

/** 종이에 남은 붓 자국 하나 — 색과 굵기까지 (§5.2). */
export type FillMark = {
  readonly d: string
  readonly colour: PadColour
  readonly width: number
}

type Marks = {
  readonly committed: readonly FillMark[]
  /** 지금 긋고 있는 자국. 굵기가 바뀌면 여기서 끊기고 다음 자국이 이어 간다. */
  readonly live: FillMark | null
}

/** 긋는 중인 자국의 원본 — 이벤트가 렌더보다 빠르므로 ref다. */
type Pen = {
  d: string
  colour: PadColour
  width: number
  /** 마지막 점 — 굵기가 바뀌어 자국이 갈릴 때 새 자국이 여기서 시작한다. */
  last: StagePoint
}

export function FillingSurface({
  colour,
  onSweep,
}: {
  /** 지금 집혀 있는 패드. 이 자국의 색이다. */
  colour: PadColour
  /**
   * 붓이 이만큼 지나갔다 — 집계에게 (§6.1).
   *
   * 샘플마다 불린다. 화면에 보이는 것은 아무것도 바꾸지 않는다: 채움이 얼마나 찼는지는
   * 아이도 보호자도 볼 일이 없고(§6.1 마지막 항), 이 콜백은 공개 시점을 정하는 쪽으로만
   * 흐른다.
   */
  onSweep?: (from: StagePoint, to: StagePoint, radius: number) => void
}) {
  const [marks, setMarks] = useState<Marks>({ committed: [], live: null })
  const pen = useRef<Pen | null>(null)

  /**
   * 방금 들어온 접촉의 필압.
   *
   * `useStagePointer`는 좌표만 넘긴다 — 세 화면이 나눠 쓰는 장부라 한 화면의 붓 사정이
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
    const live: FillMark = { d: moveTo(point), colour, width }
    pen.current = { ...live, last: point }
    setMarks((current) => ({
      committed: current.live === null ? current.committed : [...current.committed, current.live],
      live,
    }))
  }

  const begin = (point: StagePoint) => {
    const width = brushWidth(pressure.current)
    open(point, width)
    /* 톡 친 자리에도 자국이 남는다 — 집계도 그 자리를 본다 (§5.2 조작). */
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
      const live: FillMark = { d, colour: carrying.colour, width }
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

  return (
    <svg
      data-testid="fill-surface"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-tracing-surface"
      {...pointer.handlers}
      /* 이벤트가 훅에 닿기 전에 필압만 걷어 둔다. 훅이 보는 이벤트는 그대로다. */
      onPointerDown={(event: ReactPointerEvent<SVGSVGElement>) => {
        pressure.current = typeof event.pressure === 'number' ? event.pressure : undefined
        pointer.handlers.onPointerDown(event)
      }}
      onPointerMove={(event: ReactPointerEvent<SVGSVGElement>) => {
        pressure.current = typeof event.pressure === 'number' ? event.pressure : undefined
        pointer.handlers.onPointerMove(event)
      }}
    >
      {/* 자국은 전부 보존된다. 덧칠은 위에 얹히고, 되돌리기도 지우개도 없다 (§5.2 덧칠). */}
      <g data-testid="fill-marks">
        {[...marks.committed, ...(marks.live === null ? [] : [marks.live])].map((mark, index) => (
          <path
            key={index}
            className="play-paint-mark"
            data-colour={mark.colour}
            stroke={crayonVar(mark.colour)}
            strokeWidth={mark.width}
            d={mark.d}
          />
        ))}
      </g>
    </svg>
  )
}
