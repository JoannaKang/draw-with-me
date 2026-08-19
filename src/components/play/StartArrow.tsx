'use client'

import { useMemo } from 'react'

import { useLocale } from '@/lib/i18n/LocaleProvider'
import { GUIDE_WIDTH, STAGE_VIEWBOX, type TracingArt } from '@/lib/subjects/tracing'
import { samplePath, type StagePoint } from '@/lib/tracing/centreline'

/**
 * 시작점 화살표 — "여기부터!" (play-loop §5.4 · 결정 038 / D-46).
 *
 * One arrow on the whole screen, on the start of the stroke the asset nominated
 * as its anchor, leaning the way that stroke sets off (§9.1 요구 3·5). It is a
 * drawing, not a control: no border, no fill, no shadow, no tap — the visual
 * language of a button here would tell the child to press the paper instead of
 * drawing on it (session-setup §6.2의 화살표 규칙).
 *
 * 제어 컴포넌트다. Whether the arrow is up is a property of the drawing, not of
 * this component: it goes when the first mark starts, it never comes back to
 * hurry anyone along (결정 024 / D-31), and after a pause it is up again exactly
 * when there is still no mark. All three are one line in the parent — 상태 파생 —
 * and none of them is a timer here.
 */

/** 시작점에서 화살표 꼬리까지, 접선의 반대 방향으로 (무대 단위). */
const REACH = GUIDE_WIDTH * 2.6

/** 꼬리를 종이 위쪽으로 띄우는 높이 — 화살표가 획을 가리지 않고 내려온다. */
const RISE = GUIDE_WIDTH * 2.6

/** 무대 가장자리에서 이만큼은 안쪽에 둔다. */
const MARGIN = GUIDE_WIDTH

/** 문구가 꼬리 옆에 서므로 위쪽은 글자 높이만큼만 더 비운다. */
const TOP_ROOM = GUIDE_WIDTH * 1.6

/** 화살촉과 시작점 사이의 숨. 점 위에 촉이 겹치지 않게. */
const GAP = GUIDE_WIDTH * 0.45

const DOT_RADIUS = GUIDE_WIDTH * 0.28
const HEAD = GUIDE_WIDTH * 0.42
const BEND = GUIDE_WIDTH * 0.16
const LABEL_GAP = GUIDE_WIDTH * 0.5
const FONT_SIZE = GUIDE_WIDTH * 0.85
const INK_WIDTH = GUIDE_WIDTH * 0.13

/** 무대 좌표 소수 1자리 — path 문자열이 길어지는 것만 막는다. */
const coord = (value: number): number => Math.round(value * 10) / 10

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value))

type Arrow = {
  /** 앵커 획의 시작점 — 그룹의 원점. */
  readonly start: StagePoint
  /** 시작점 기준 꼬리 위치. */
  readonly tail: StagePoint
  /** 시작점 기준 화살촉 위치. */
  readonly tip: StagePoint
  /** 꼬리 → 촉 단위 벡터. 화살촉의 두 획이 이걸 따라 벌어진다. */
  readonly heading: StagePoint
  /** 문구를 꼬리의 어느 쪽으로 흘릴지 — 무대 밖으로 나가지 않는 쪽. */
  readonly anchor: 'start' | 'end'
}

/**
 * 앵커 획의 첫 샘플과 그 접선에서 화살표 한 벌을 얻는다.
 *
 * The tail is placed back along the tangent and lifted off the line, then
 * brought inside the stage if that put it over an edge — which is exactly what
 * happens on a stroke that starts near the paper's edge, as the dinosaur's back
 * does. Bringing it in changes where the arrow flies from, and the arrow is
 * drawn from tail to start, so it still lands on the same point pointing the
 * same way the stroke leaves it.
 *
 * A stroke the path walker could not read yields no arrow rather than an
 * exception (CLAUDE.md rule 4).
 */
function arrowFor(art: TracingArt): Arrow | null {
  const stroke = art.strokes[art.anchor]
  const samples = samplePath(stroke?.d ?? '')
  const start = samples[0]
  if (start === undefined) return null

  const next = samples.find(
    (point) => Math.hypot(point.x - start.x, point.y - start.y) > 0,
  )
  const away = next === undefined ? { x: 1, y: 0 } : { x: next.x - start.x, y: next.y - start.y }
  const span = Math.hypot(away.x, away.y) || 1
  const unit = { x: away.x / span, y: away.y / span }

  // 위쪽 수직 방향 — 두 후보 중 y가 작은 쪽이 종이의 위다.
  const perpendicular =
    unit.x > 0 ? { x: unit.y, y: -unit.x } : { x: -unit.y, y: unit.x }

  const tail = {
    x: clamp(
      start.x - unit.x * REACH + perpendicular.x * RISE,
      MARGIN,
      STAGE_VIEWBOX.width - MARGIN,
    ),
    y: clamp(
      start.y - unit.y * REACH + perpendicular.y * RISE,
      TOP_ROOM,
      STAGE_VIEWBOX.height - MARGIN,
    ),
  }

  const run = { x: start.x - tail.x, y: start.y - tail.y }
  const length = Math.hypot(run.x, run.y) || 1
  const heading = { x: run.x / length, y: run.y / length }

  return {
    start,
    tail: { x: tail.x - start.x, y: tail.y - start.y },
    tip: { x: -heading.x * GAP, y: -heading.y * GAP },
    heading,
    // 문구는 무대 안쪽으로 흐른다 — 왼쪽에서 시작한 꼬리는 오른쪽으로.
    anchor: tail.x < STAGE_VIEWBOX.width / 2 ? 'start' : 'end',
  }
}

/** 화살표 옆에 문구가 서는 자리 — 꼬리 바깥쪽이 아니라 무대 안쪽으로 (§4 레이아웃). */
const labelOffset = (anchor: Arrow['anchor']): number =>
  anchor === 'start' ? LABEL_GAP : -LABEL_GAP

export function StartArrow({ art, visible }: { art: TracingArt; visible: boolean }) {
  const { t } = useLocale()
  const arrow = useMemo(() => arrowFor(art), [art])

  if (!visible || arrow === null) return null

  const { tail, tip, heading } = arrow
  // 손그림 티가 나게 살짝 휘어진 자루 — 제어점을 진행 방향의 옆으로 민다.
  const bend = { x: -heading.y, y: heading.x }
  const middle = {
    x: (tail.x + tip.x) / 2 + bend.x * BEND,
    y: (tail.y + tip.y) / 2 + bend.y * BEND,
  }

  const barb = (turn: number): string => {
    const angle = Math.atan2(heading.y, heading.x) + Math.PI + turn
    return `M ${coord(tip.x)} ${coord(tip.y)} L ${coord(
      tip.x + Math.cos(angle) * HEAD,
    )} ${coord(tip.y + Math.sin(angle) * HEAD)}`
  }

  return (
    <svg
      data-testid="start-arrow"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="pointer-events-none absolute inset-0 h-full w-full text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth={INK_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g
        data-testid="start-arrow-mark"
        transform={`translate(${coord(arrow.start.x)} ${coord(arrow.start.y)})`}
      >
        {/* 시작점의 굵은 점 — 화살표가 가리키는 바로 그 자리 (§5.4 형태). */}
        <circle r={DOT_RADIUS} fill="currentColor" stroke="none" />

        <path
          d={`M ${coord(tail.x)} ${coord(tail.y)} Q ${coord(middle.x)} ${coord(
            middle.y,
          )} ${coord(tip.x)} ${coord(tip.y)}`}
        />
        <path d={barb(0.42)} />
        <path d={barb(-0.42)} />

        {/* 화살표와 한 덩어리 — 함께 오고 함께 간다 (§5.4 문구). */}
        <text
          x={coord(tail.x + labelOffset(arrow.anchor))}
          y={coord(tail.y)}
          textAnchor={arrow.anchor}
          fontSize={FONT_SIZE}
          fill="currentColor"
          stroke="none"
          className="font-display"
        >
          {t('trace.start')}
        </text>
      </g>
    </svg>
  )
}
