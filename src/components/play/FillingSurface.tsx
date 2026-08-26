'use client'

import { useId } from 'react'

import { useBrushMarks, type ScratchMark } from '@/lib/play/useBrushMarks'
import { crayonVar, type PadColour } from '@/lib/paint/palette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * SF 칠하기 표면 — 빈 종이와 아이의 손 사이 (scratch-loop §5.2 · §5.5).
 *
 * 단계 2의 종이에는 **영역이 없다.** 칠할 칸도, 따라갈 밴드도, 안팎의 판정도 없고,
 * 아이의 자국은 어디에 있든 같은 종류의 자국이다 — 그래서 이 표면이 하는 일은 하나다:
 * 손이 지나간 자리에 붓 자국을 남기고, 그 자국이 어디를 지나갔는지 집계에 알린다.
 *
 * **연출이 없다.** 반짝임도, 소리도, 펄스도, 진행 표시도 없다 (§5.5). 자국이 남는
 * 것이 반응의 전부이고, "얼마나 칠했나"를 암시하는 신호는 진행 표시가 되어 이 놀이가
 * 금지한 자리에 선다.
 *
 * 손과 붓은 `useBrushMarks`가 든다 — 긁기 표면(SR)과 **같은 한 벌**이다. 같은 아이가
 * 같은 펜으로 하는 일이라 자국이 만들어지는 방식이 화면마다 다를 이유가 없다.
 */

export type { ScratchMark }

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
  /** 붓이 이만큼 지나갔다 — 집계에게 (§6.1). */
  onSweep?: (from: StagePoint, to: StagePoint, radius: number) => void
  /** 종이 위 자국 전부 — 바뀔 때마다 (§11.1 겹 ①). */
  onMarks?: (marks: readonly ScratchMark[]) => void
}) {
  const { marks, handlers } = useBrushMarks({ colour, onSweep, onMarks })

  /** 오려내기 clip 하나. 표면마다 다른 id라 두 종이가 한 화면에 있어도 섞이지 않는다. */
  const clip = useId()

  return (
    <svg
      data-testid="fill-surface"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-tracing-surface"
      {...handlers}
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
        <MarkLayer testId="fill-marks-outside" className="play-scratch-outside" marks={marks} />
      )}

      {/* 자국은 전부 보존된다. 덧칠은 위에 얹히고, 되돌리기도 지우개도 없다 (§5.2 덧칠). */}
      <MarkLayer
        testId="fill-marks"
        marks={marks}
        clip={typeof cutout === 'string' ? clip : null}
      />
    </svg>
  )
}

/**
 * 아이가 남긴 자국 한 겹 (§11.1 겹 ①).
 *
 * 오려냄은 이 겹을 두 번 그리는 일이고 — 밖의 물러난 겹, 안의 clip된 겹 — **자국의
 * 원본은 하나**다. 두 겹이 서로 다른 목록을 들면 그때부터 아이의 종이가 두 곳에 있게
 * 된다. 긁기 표면(SR)도 같은 겹을 쓴다: 색이 깔리는 방식이 두 모드에서 같아야 한 아이의
 * 손이 같은 자국을 남긴다.
 */
export function MarkLayer({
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
