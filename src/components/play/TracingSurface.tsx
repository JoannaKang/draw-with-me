'use client'

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import { GUIDE_WIDTH, STAGE_VIEWBOX, type TracingArt } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'
import {
  createTracingJudge,
  type TracingJudge,
  type TracingProgress,
} from '@/lib/tracing/judgement'

/**
 * S3 드로잉 표면 — 아이의 손과 판정 엔진 사이 (play-loop §4 · §5.3 ① · §5.6).
 *
 * The layer that sits on top of the guide and takes the pointer. Two things are
 * drawn from what the child does, in the same crayon, because the child does
 * not tell them apart (§5.3 ①):
 *
 *   trail — every mark the child made, on a guide or on the bare paper. Nothing
 *           is erased, dimmed or straightened (§5.6, PRD 4.7).
 *   fill  — the guide, redrawn in crayon over the stretches the child actually
 *           passed. Those stretches are `spans`, and only `spans`: joining up
 *           the rest of a finished stroke is the completion animation, which is
 *           a later step (결정 040).
 *
 * 필압·기울기는 여기에 없다. Pressure does not reach the judgement (§4) and the
 * guaranteed-minimum-density mapping is the ui round's; a mark made by barely
 * touching the glass comes out exactly as dark as any other, because a faint
 * line reads to a two-year-old as "it did not draw" — a failure signal.
 */

/** 아이 획의 굵기 = 가이드 굵기 W (play-loop §4) — 지나가면 밴드가 정확히 덮인다. */
export const CRAYON_WIDTH = GUIDE_WIDTH

/** 무대 좌표 소수 1자리 = 0.05mm 남짓. 궤적 path 문자열이 길어지는 것만 막는다. */
const coord = (value: number): string => String(Math.round(value * 10) / 10)

/** dasharray는 pathLength 1 기준의 비율이라 자릿수가 다르다. */
const ratio = (value: number): string => String(Math.round(value * 1e4) / 1e4)

const moveTo = (point: StagePoint): string => `M ${coord(point.x)} ${coord(point.y)}`
const lineTo = (point: StagePoint): string => ` L ${coord(point.x)} ${coord(point.y)}`

/** 화면에 보이는 것 전부. 포인터 장부는 여기 없다 — 렌더를 부르지 않기 때문이다. */
type SurfaceView = {
  /** 어느 도안의 상태인지. art가 바뀌면 종이가 바뀐 것이라 전부 새로 시작한다. */
  readonly art: TracingArt
  /**
   * 이 종이의 판정기.
   *
   * State rather than a ref because it is not a ref: it is created once with
   * the artwork, thrown away with it, and read on every pointer move. Rendering
   * reads `progress`, never the judge, so the judge mutating inside itself is
   * invisible here.
   */
  readonly judge: TracingJudge
  /** 손을 뗀 궤적들. 다시 계산하지 않는다. */
  readonly committed: readonly string[]
  /** 지금 그리는 중인 궤적. move마다 뒤에 한 점씩 붙는다. */
  readonly live: string | null
  readonly progress: TracingProgress
}

function openPaper(art: TracingArt): SurfaceView {
  const judge = createTracingJudge(art)
  return { art, judge, committed: [], live: null, progress: judge.progress() }
}

/**
 * 포인터 장부 — ref다. 렌더에 나타나지 않고, 컴포넌트 수명 동안만 산다.
 *
 * Module-level state would leak between the tests that check palm rejection, and
 * — more to the point — between two children on two stages.
 */
type PointerLedger = {
  /** 펜슬이 한 번이라도 관측됐는가 (D-48). 되돌아가지 않는다. */
  penSeen: boolean
  /** 지금 그리고 있는 포인터. 두 번째 포인터는 여기서 걸린다. */
  activeId: number | null
  activeType: string | null
  /** live 궤적의 현재 값 — 이벤트가 렌더보다 빨라도 어긋나지 않게 ref가 원본이다. */
  live: string | null
}

export function TracingSurface({ art }: { art: TracingArt }) {
  const ledger = useRef<PointerLedger>({
    penSeen: false,
    activeId: null,
    activeType: null,
    live: null,
  })

  /**
   * 판정기는 상태를 들고 있으므로 렌더마다 만들면 아이가 그은 것이 사라진다 — 종이
   * 한 장에 판정기 하나, art가 바뀔 때만 새로.
   */
  const [view, setView] = useState<SurfaceView>(() => openPaper(art))
  if (view.art !== art) setView(openPaper(art))
  const judge = view.judge

  /** 새 종이에는 반쯤 그리던 궤적도 잡고 있던 포인터도 없다. penSeen만 남는다 — 같은 손이다. */
  useEffect(() => {
    ledger.current.activeId = null
    ledger.current.activeType = null
    ledger.current.live = null
  }, [art])

  /**
   * 클라이언트 좌표 → 무대 viewBox 좌표.
   *
   * The stage is a fixed aspect ratio (globals.css `play-stage-paper`), so the
   * rect is all the transform there is — no `getScreenCTM`, which jsdom does
   * not have and which would cost a matrix per move on the device. A stage with
   * no size yet, or a coordinate that is not a number, yields no point rather
   * than an exception (CLAUDE.md rule 4).
   */
  const toStage = (event: ReactPointerEvent<SVGSVGElement>): StagePoint | null => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!(rect.width > 0) || !(rect.height > 0)) return null

    const x = (event.clientX - rect.left) * (STAGE_VIEWBOX.width / rect.width)
    const y = (event.clientY - rect.top) * (STAGE_VIEWBOX.height / rect.height)
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null

    return { x, y }
  }

  /** 손을 뗀다 — 지금까지 그은 것을 확정하고, 이후 재계산에서 뺀다. */
  const commit = () => {
    const finished = ledger.current.live
    ledger.current.activeId = null
    ledger.current.activeType = null
    ledger.current.live = null
    if (finished === null) return

    setView((current) => ({
      ...current,
      committed: [...current.committed, finished],
      live: null,
    }))
  }

  /**
   * 팜 리젝션 (§5.6 / D-48).
   *
   * A pen anywhere on the stage retires touch for the rest of the session, and
   * if the palm got there first it is dropped mid-mark so the pencil can draw —
   * a stage locked to the heel of a hand would be a stage that never draws.
   * Until a pen shows up the finger is the pencil, and mouse is always let
   * through so the stage can be looked at on a desktop.
   */
  const observe = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== 'pen' || ledger.current.penSeen) return
    ledger.current.penSeen = true
    if (ledger.current.activeType === 'touch') commit()
  }

  const accepts = (event: ReactPointerEvent<SVGSVGElement>): boolean =>
    event.pointerType !== 'touch' || !ledger.current.penSeen

  /** 판정 한 점 — 궤적을 잇고, 진행이 실제로 바뀐 경우에만 상태를 갈아 끼운다. */
  const draw = (point: StagePoint) => {
    const opening = ledger.current.live === null
    // The engine hands back the same object when nothing moved, so a move over
    // ground already covered costs no render at all.
    const progress = opening ? judge.beginStroke(point) : judge.extendStroke(point)

    const live = opening ? moveTo(point) : ledger.current.live + lineTo(point)
    ledger.current.live = live

    setView((current) =>
      current.live === live && current.progress === progress
        ? current
        : { ...current, live, progress },
    )
  }

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    observe(event)
    if (!accepts(event)) return
    // 첫 포인터 하나만 (§5.6 마지막 방어선).
    if (ledger.current.activeId !== null) return

    ledger.current.activeId = event.pointerId
    ledger.current.activeType = event.pointerType

    const point = toStage(event)
    if (point !== null) draw(point)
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
    if (point !== null) draw(point)
  }

  const onPointerEnd = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (ledger.current.activeId !== event.pointerId) return
    commit()
  }

  return (
    <svg
      data-testid="tracing-surface"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-tracing-surface"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={onPointerEnd}
    >
      {/*
       * 지나간 구간만 (§5.3 ①). The guide's own path is redrawn in crayon with a
       * dash pattern cut to the span, so the fill lies exactly on the centre
       * line the judgement measured — no second geometry to drift from it.
       */}
      <g data-testid="tracing-fill">
        {view.progress.strokes.map((stroke, index) =>
          stroke.spans.map((span, spanIndex) => {
            const length = span.end - span.start
            if (!(length > 0)) return null

            return (
              <path
                key={`${index}-${spanIndex}`}
                data-stroke={index}
                className="play-crayon-stroke"
                d={art.strokes[index]?.d}
                strokeWidth={CRAYON_WIDTH}
                pathLength={1}
                strokeDasharray={`${ratio(length)} ${ratio(1 - length)}`}
                strokeDashoffset={ratio(-span.start)}
              />
            )
          }),
        )}
      </g>

      {/* 아이가 그은 것 전부, 밴드 밖 자국까지 (§5.6). */}
      <g data-testid="tracing-trail">
        {view.committed.map((d, index) => (
          <path key={index} className="play-crayon-stroke" strokeWidth={CRAYON_WIDTH} d={d} />
        ))}
        {view.live === null ? null : (
          <path
            data-testid="tracing-trail-live"
            className="play-crayon-stroke"
            strokeWidth={CRAYON_WIDTH}
            d={view.live}
          />
        )}
      </g>
    </svg>
  )
}
