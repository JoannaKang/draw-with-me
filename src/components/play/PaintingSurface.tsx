'use client'

import { useEffect, useState, useRef } from 'react'

import { CRAYON_WIDTH, lineTo, moveTo } from './crayonMarks'
import { useStagePointer } from '@/lib/play/useStagePointer'
import { crayonVar, type CrayonColour } from '@/lib/paint/palette'
import { regionAt, type RegionShape } from '@/lib/paint/regions'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * S4 드로잉 표면 — 아이의 손과 색칠 영역 사이 (play-loop §6.2 · §6.5).
 *
 * 이 층이 하는 판정은 하나다: **지금 닿은 곳이 영역 안인가.** 안이면 그 영역이 칠해지기
 * 시작하고(§6.2), 밖이면 쥔 색의 자국이 종이에 남는다(§6.5 5행). 탭과 문지르기를 나누지
 * 않는다 — 손이 닿는 모든 샘플에 같은 질문을 하면, 톡 친 아이에게는 "톡 치니 칠해졌다"로,
 * 문지른 아이에게는 "문질러서 칠해졌다"로 읽힌다 (§6.2의 해소).
 *
 * 되돌리기도 지우개도 없다 (§6.5). 손을 어디로 가져가든 무언가는 일어나고, 일어난 것은
 * 남는다 — 실패 상태가 없다는 것의 S4판이다.
 *
 * 팜 리젝션·첫 포인터 규칙은 S3과 같은 한 벌이다 (`useStagePointer`, D-48).
 */

/**
 * 종이에 남은 자국 하나 — 그은 색까지 함께 (§8.3 겹 ②).
 *
 * S5가 무대에 올리는 것이 이것 그대로다: 밴드 밖이든 여백이든, 아이가 그은 것은 작품의
 * 한 겹이고 정리되지 않는다 (§7.2).
 */
export type PaintedMark = {
  readonly d: string
  readonly colour: CrayonColour
}

type Marks = {
  readonly committed: readonly PaintedMark[]
  /** 지금 그리는 중인 자국. 영역에 들어가는 순간 끊긴다. */
  readonly live: PaintedMark | null
}

export function PaintingSurface({
  shapes,
  colour,
  onPaint,
  onMarks,
}: {
  shapes: readonly RegionShape[]
  /** 지금 쥔 크레용. 자국의 색이자 채움의 색이다. */
  colour: CrayonColour
  /** 크레용이 영역에 닿았다 — 닿은 자리와 함께. 샘플마다 불린다. */
  onPaint: (slug: string, at: StagePoint) => void
  /**
   * 종이 위 자국 전부 — 바뀔 때마다 (§8.3 겹 ②).
   *
   * S3의 `onArtwork`와 같은 자리의 같은 일이다: 다음 화면은 같은 종이의 다음 장면이라
   * (§2.2), 여기 있는 것이 그대로 넘어가야 한다. 그리는 중인 자국도 포함한다 — 손이
   * 아직 닿아 있는 채로 모서리를 톡 친 아이도 그 자국을 가지고 간다.
   */
  onMarks?: (marks: readonly PaintedMark[]) => void
}) {
  const [marks, setMarks] = useState<Marks>({ committed: [], live: null })

  /** 그리는 중인 자국의 원본 — 이벤트가 렌더보다 빨라도 어긋나지 않게 ref다. */
  const pen = useRef<string | null>(null)

  /** 자국을 끊고 확정한다. 영역에 들어갔을 때도, 손을 뗐을 때도 같은 일이다. */
  const commit = () => {
    const finished = pen.current
    pen.current = null
    if (finished === null) return

    setMarks((current) => ({
      committed:
        current.live === null ? current.committed : [...current.committed, current.live],
      live: null,
    }))
  }

  const touch = (point: StagePoint) => {
    const slug = regionAt(shapes, point)

    if (slug !== null) {
      /*
       * 영역 안 — 채움이 이 자리에서 번진다 (§6.2).
       *
       * 자국은 여기서 끊는다. The colour is already going onto the whole area, so a
       * crayon line drawn across it as well would be a second, darker mark inside
       * the fill — and dragging out the other side would then be one continuous
       * line straight through, which is not what the child did.
       */
      commit()
      onPaint(slug, point)
      return
    }

    // 도안 밖 종이 — flood-fill이 아니라 자유 낙서 (§6.5 5행).
    const opening = pen.current === null
    const d = opening ? moveTo(point) : pen.current + lineTo(point)
    pen.current = d

    setMarks((current) =>
      current.live?.d === d ? current : { ...current, live: { d, colour } },
    )
  }

  const pointer = useStagePointer({
    onBegin: touch,
    onExtend: touch,
    onEnd: commit,
  })

  /** 인계 콜백은 ref로 든다 — 부모의 렌더 횟수가 이 보고의 박자가 되지 않게 (S3과 같다). */
  const report = useRef(onMarks)
  useEffect(() => {
    report.current = onMarks
  }, [onMarks])

  useEffect(() => {
    report.current?.(marks.live === null ? marks.committed : [...marks.committed, marks.live])
  }, [marks])

  return (
    <svg
      data-testid="paint-surface"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-tracing-surface"
      {...pointer.handlers}
    >
      {/* 아이가 여백에 그은 것 전부. 굵기는 S3과 같은 W다 (§4 · §6.5). */}
      <g data-testid="paint-scribbles">
        {marks.committed.map((mark, index) => (
          <path
            key={index}
            className="play-paint-mark"
            stroke={crayonVar(mark.colour)}
            strokeWidth={CRAYON_WIDTH}
            d={mark.d}
          />
        ))}
        {marks.live === null ? null : (
          <path
            data-testid="paint-scribble-live"
            className="play-paint-mark"
            stroke={crayonVar(marks.live.colour)}
            strokeWidth={CRAYON_WIDTH}
            d={marks.live.d}
          />
        )}
      </g>
    </svg>
  )
}
