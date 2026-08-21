'use client'

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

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

/**
 * 종이에 남은 붓 자국 하나 — 색과 굵기까지 (§5.2 · §11.1 겹 ①).
 *
 * 작품에 남는 것이 이것이다. **실루엣 안팎을 구분해 담지 않는다** — 안팎은 실루엣이
 * 정하는 파생값이고, 자산이 다듬어지면 같은 자국의 안팎이 달라진다. 아이가 남긴 것은
 * 자국 그 자체다 (§11.1 · PRD 4.7).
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

export function FillingSurface({
  colour,
  cutout,
  onSweep,
  onMarks,
}: {
  /** 지금 집혀 있는 패드. 이 자국의 색이다. */
  colour: PadColour
  /**
   * 실루엣이 종이를 오려내고 있는가 — 그 형상의 path, 아직이면 없음 (§6.3 · §6.5).
   *
   * **자국의 원본은 하나다.** 오려냄은 좌표를 자르는 일이 아니라 같은 자국을 두 번
   * 그리는 일이다: 아래 겹은 종이 전체에 물러난 톤으로, 위 겹은 실루엣에 clip되어 아이가
   * 칠한 그대로. 경계를 가로지른 한 획은 그 자리에서 저절로 갈리고(§6.5 3행), 밖에 남은
   * 색은 지워지지 않는다 (§6.3 — 삭제·완전투명 금지).
   */
  cutout?: string | null
  /**
   * 붓이 이만큼 지나갔다 — 집계에게 (§6.1).
   *
   * 샘플마다 불린다. 화면에 보이는 것은 아무것도 바꾸지 않는다: 채움이 얼마나 찼는지는
   * 아이도 보호자도 볼 일이 없고(§6.1 마지막 항), 이 콜백은 공개 시점을 정하는 쪽으로만
   * 흐른다.
   */
  onSweep?: (from: StagePoint, to: StagePoint, radius: number) => void
  /**
   * 종이 위 자국 전부 — 바뀔 때마다 (§11.1 겹 ①).
   *
   * `PaintingSurface.onMarks`와 같은 자리의 같은 일이다. 그리는 중인 자국도 함께 간다:
   * 손이 아직 닿아 있는 채로 모서리를 톡 친 아이도 그 자국을 가지고 간다.
   */
  onMarks?: (marks: readonly ScratchMark[]) => void
}) {
  const [marks, setMarks] = useState<Marks>({ committed: [], live: null })
  const pen = useRef<Pen | null>(null)

  /** 오려내기 clip 하나. 표면마다 다른 id라 두 종이가 한 화면에 있어도 섞이지 않는다. */
  const clip = useId()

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

  const drawn = marks.live === null ? marks.committed : [...marks.committed, marks.live]

  useEffect(() => {
    report.current?.(marks.live === null ? marks.committed : [...marks.committed, marks.live])
  }, [marks])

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
      {typeof cutout !== 'string' ? null : (
        <defs>
          <clipPath id={clip}>
            <path d={cutout} />
          </clipPath>
        </defs>
      )}

      {/*
       * 실루엣 밖 — 한 겹 가라앉은 종이 결 아래 (§6.3 물러남).
       *
       * 종이 전체에 그려 두고 위 겹이 안쪽을 덮는다. 아래에 있으므로 밖에 남는 것은
       * 이 톤이고, 안은 위 겹이 가진 원래 톤이다. 지워지는 자국은 하나도 없다.
       */}
      {typeof cutout !== 'string' ? null : (
        <Layer testId="fill-marks-outside" className="play-scratch-outside" marks={drawn} />
      )}

      {/* 자국은 전부 보존된다. 덧칠은 위에 얹히고, 되돌리기도 지우개도 없다 (§5.2 덧칠). */}
      <Layer
        testId="fill-marks"
        marks={drawn}
        clip={typeof cutout === 'string' ? clip : null}
      />
    </svg>
  )
}

/**
 * 같은 자국을 그리는 한 겹.
 *
 * 두 번 불린다(밖의 물러난 겹, 안의 clip된 겹)는 것이 오려냄의 전부다 — **자국의 원본은
 * 하나이고 여기서 두 번 그려질 뿐이다.** 두 겹이 서로 다른 목록을 들면 그때부터 아이의
 * 종이가 두 곳에 있게 된다.
 */
function Layer({
  testId,
  marks,
  className,
  clip,
}: {
  testId: string
  marks: readonly ScratchMark[]
  className?: string
  clip?: string | null
}) {
  return (
    <g
      data-testid={testId}
      {...(className === undefined ? {} : { className })}
      {...(clip === null || clip === undefined ? {} : { clipPath: `url(#${clip})` })}
    >
      {marks.map((mark, index) => (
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
  )
}
