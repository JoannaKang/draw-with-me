'use client'

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import { GUIDE_WIDTH, STAGE_VIEWBOX, type TracingArt } from '@/lib/subjects/tracing'
import { samplePath, type StagePoint } from '@/lib/tracing/centreline'
import {
  createTracingJudge,
  type CoverageSpan,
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
 *           passed. Those stretches are `spans`, and only `spans` (결정 040).
 *   join  — the rest of a stroke, drawn on when that stroke is finished (§5.3 ②)
 *           and, at the end, on every stroke at once (§5.8). Same crayon again,
 *           and never over anything the child put outside the band.
 *
 * 필압·기울기는 여기에 없다. Pressure does not reach the judgement (§4) and the
 * guaranteed-minimum-density mapping is the ui round's; a mark made by barely
 * touching the glass comes out exactly as dark as any other, because a faint
 * line reads to a two-year-old as "it did not draw" — a failure signal.
 */

/** 아이 획의 굵기 = 가이드 굵기 W (play-loop §4) — 지나가면 밴드가 정확히 덮인다. */
export const CRAYON_WIDTH = GUIDE_WIDTH

/**
 * 전체 완성 연출에서 인계까지 0.8초 (play-loop §5.8).
 *
 * The joining-up and the sparkles happen inside it, and so does anything else
 * the child draws — the finale never takes the hand off the paper (결정 012).
 */
export const PICTURE_HANDOVER_MS = 800

/** 반짝이 팔 길이·굵기 — 무대 단위. 딩벳 하나 크기이지 파티클이 아니다 (§5.8). */
const SPARKLE_ARM = GUIDE_WIDTH * 0.42
const SPARKLE_GAP = GUIDE_WIDTH * 0.14
const SPARKLE_WIDTH = GUIDE_WIDTH * 0.11

/** 전체 완성에 튀는 반짝이 개수 — "서너 개" (§5.8). */
const FINALE_SPARKLES = 4

/** 반짝이가 획 옆으로 비켜 앉는 거리 — 크레용 획(굵기 W) 위에 묻히지 않게. */
const SPARKLE_LIFT = GUIDE_WIDTH

/** 이 아래로 짧은 구간은 dasharray 반올림에서 사라진다 — 그릴 것이 없다. */
const GAP_EPSILON = 1e-4

/** 무대 좌표 소수 1자리 = 0.05mm 남짓. 궤적 path 문자열이 길어지는 것만 막는다. */
const coord = (value: number): string => String(Math.round(value * 10) / 10)

/** dasharray는 pathLength 1 기준의 비율이라 자릿수가 다르다. */
const ratio = (value: number): string => String(Math.round(value * 1e4) / 1e4)

const moveTo = (point: StagePoint): string => `M ${coord(point.x)} ${coord(point.y)}`
const lineTo = (point: StagePoint): string => ` L ${coord(point.x)} ${coord(point.y)}`

/**
 * 가이드 path 한 벌을 구간 하나만큼 잘라 크레용으로 다시 그린다 (결정 041).
 *
 * `pathLength=1` makes the dash pattern a fraction of the stroke, so the piece
 * lies on exactly the centre line the judgement measured — there is no second
 * geometry that could drift from it. A join carries the class that draws it on
 * from its own start, which is why joining up looks like a line still being
 * drawn rather than a result being swapped in (§5.3 ②).
 */
function cutToSpan(
  d: string | undefined,
  span: CoverageSpan,
  key: string,
  strokeIndex: number,
  join?: string,
) {
  const length = span.end - span.start
  if (d === undefined || !(length > 0)) return null

  return (
    <path
      key={key}
      data-stroke={strokeIndex}
      {...(join === undefined ? {} : { 'data-join': strokeIndex })}
      className={join === undefined ? 'play-crayon-stroke' : `play-crayon-stroke ${join}`}
      d={d}
      strokeWidth={CRAYON_WIDTH}
      pathLength={1}
      strokeDasharray={`${ratio(length)} ${ratio(1 - length)}`}
      strokeDashoffset={ratio(-span.start)}
    />
  )
}

/**
 * 아직 채워지지 않은 구간 — `spans`의 여집합 (play-loop §5.3 ②의 "남은 점선").
 *
 * The spans a judge hands back are sorted and disjoint, so the gaps between
 * them are the whole of what is left, and that is precisely what the join
 * animation draws along.
 */
function gapsOf(spans: readonly CoverageSpan[]): CoverageSpan[] {
  const gaps: CoverageSpan[] = []
  let reached = 0

  for (const span of spans) {
    if (span.start - reached > GAP_EPSILON) gaps.push({ start: reached, end: span.start })
    reached = Math.max(reached, span.end)
  }
  if (1 - reached > GAP_EPSILON) gaps.push({ start: reached, end: 1 })

  return gaps
}

/**
 * 전체 완성 순간에 얼려 둔 연출 (play-loop §5.8).
 *
 * Frozen because the child keeps drawing through the finale: if the gaps were
 * recomputed as the judgement moved on, a line already joining up would jump
 * back under a hand that was still going. What is drawn on is what was left at
 * the moment the picture became whole.
 */
type Finale = {
  /** 획별 남은 구간. */
  readonly gaps: readonly (readonly CoverageSpan[])[]
  /** 이미 획 완성으로 이어 그려진 획 — 여기서 다시 그리지 않는다. */
  readonly already: readonly boolean[]
}

/** 손그림 반짝이 하나 (⑥). 자기 애니메이션이 끝나면 스스로 나간다. */
type Sparkle = { readonly id: number; readonly x: number; readonly y: number }

/**
 * 중심선 위 `along`(0..1)쯤에서 옆으로 비켜난 자리에 반짝이 하나.
 *
 * Close enough is the whole requirement: this is a dingbat thrown along a
 * stroke, not a measurement, so walking the samples by index rather than by arc
 * length is exactly as good and costs nothing. It is pushed off the centre line
 * because a sparkle drawn on top of a finished crayon stroke is a sparkle
 * nobody sees — the stroke is W wide and the child has just filled it in.
 */
function sparkleAt(
  spine: readonly StagePoint[] | undefined,
  along: number,
  id: number,
  lift: number,
): Sparkle | null {
  if (spine === undefined || spine.length === 0) return null

  const at = Math.min(spine.length - 1, Math.round((spine.length - 1) * along))
  const point = spine[at]
  const before = spine[Math.max(0, at - 1)]
  const after = spine[Math.min(spine.length - 1, at + 1)]

  const run = { x: after.x - before.x, y: after.y - before.y }
  const length = Math.hypot(run.x, run.y)
  if (!(length > 0)) return { id, x: point.x, y: point.y }

  return {
    id,
    x: point.x + (-run.y / length) * lift,
    y: point.y + (run.x / length) * lift,
  }
}

/**
 * 전체 완성의 반짝이 서너 개 (play-loop §5.8).
 *
 * Spread over the strokes rather than over the stage, so they land on the
 * drawing that was just finished. Ids are negative and fixed because the finale
 * happens once per sheet of paper — no counter to keep, and nothing impure to
 * do while rendering.
 */
function finaleSparkles(spines: readonly (readonly StagePoint[])[]): Sparkle[] {
  if (spines.length === 0) return []

  return Array.from({ length: FINALE_SPARKLES }, (_, index) =>
    sparkleAt(
      spines[index % spines.length],
      0.2 + index * 0.2,
      -(index + 1),
      // 획을 번갈아 좌우로 — 무대 전체에 흩어진 것으로 읽힌다.
      index % 2 === 0 ? SPARKLE_LIFT : -SPARKLE_LIFT,
    ),
  ).flatMap((sparkle) => (sparkle === null ? [] : [sparkle]))
}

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
  /** 이 종이에 첫 궤적이 시작됐는가 — 화살표가 나가는 신호 (§5.4). */
  started: boolean
}

export function TracingSurface({
  art,
  onDrawStart,
  onPictureComplete,
}: {
  art: TracingArt
  /** 첫 궤적이 시작될 때 한 번 — 시작점 화살표가 조용히 나간다 (§5.4). */
  onDrawStart?: () => void
  /** 전체 완성 연출이 끝났을 때 한 번, 0.8초 뒤 (§5.8). */
  onPictureComplete?: () => void
}) {
  const ledger = useRef<PointerLedger>({
    penSeen: false,
    activeId: null,
    activeType: null,
    live: null,
    started: false,
  })

  /**
   * 판정기는 상태를 들고 있으므로 렌더마다 만들면 아이가 그은 것이 사라진다 — 종이
   * 한 장에 판정기 하나, art가 바뀔 때만 새로.
   */
  const [view, setView] = useState<SurfaceView>(() => openPaper(art))
  const [finale, setFinale] = useState<Finale | null>(null)
  const [sparkles, setSparkles] = useState<readonly Sparkle[]>([])

  /** 획 중심선 — 반짝이가 앉을 자리를 여기서 고른다. 판정기와 같은 좌표계다. */
  const spines = useMemo(() => art.strokes.map((stroke) => samplePath(stroke.d)), [art])

  const fresh = view.art !== art
  if (fresh) {
    setView(openPaper(art))
    setFinale(null)
    setSparkles([])
  }

  /*
   * 전체 완성을 렌더 중에 붙잡는다 (§5.8).
   *
   * Adjusting state while rendering is the one way to capture the gaps in the
   * same pass they were last true in; an effect runs a frame later, by which
   * time a hand still moving has already changed them. The sparkles go up in the
   * same breath, and the 0.8 seconds are counted by the effect below.
   */
  if (!fresh && finale === null && view.progress.complete) {
    setFinale({
      gaps: view.progress.strokes.map((stroke) => gapsOf(stroke.spans)),
      already: view.progress.strokes.map((stroke) => stroke.complete),
    })
    setSparkles((current) => [...current, ...finaleSparkles(spines)])
  }

  const judge = view.judge

  /** 이미 반짝인 획. 완성은 한 번뿐이라 되돌아가지 않는다. */
  const sparkled = useRef<readonly boolean[]>([])
  const nextSparkle = useRef(0)

  /**
   * 인계 콜백은 ref로 든다.
   *
   * The parent hands a fresh closure on every render, and this one is read by a
   * timer that must not be restarted by that — the 0.8 seconds belong to the
   * child's drawing, not to the parent's render count.
   */
  const handover = useRef(onPictureComplete)
  useEffect(() => {
    handover.current = onPictureComplete
  }, [onPictureComplete])

  /** 새 종이에는 반쯤 그리던 궤적도 잡고 있던 포인터도 없다. penSeen만 남는다 — 같은 손이다. */
  useEffect(() => {
    ledger.current.activeId = null
    ledger.current.activeType = null
    ledger.current.live = null
    ledger.current.started = false
    sparkled.current = []
  }, [art])

  /**
   * 획이 완성될 때 그 획을 따라 반짝이 하나 (§5.3 ② 2항).
   *
   * A stroke can finish at any moment, so this one watches rather than being
   * caught in a single pass: the strokes that turned complete since the last
   * progress are the ones that sparkle, and each stroke can only do that once.
   */
  useEffect(() => {
    const before = sparkled.current
    const finished = view.progress.strokes.map((stroke) => stroke.complete)
    sparkled.current = finished

    const fired = finished.flatMap((complete, index) => {
      if (!complete || before[index] === true) return []
      nextSparkle.current += 1
      const sparkle = sparkleAt(spines[index], 0.5, nextSparkle.current, SPARKLE_LIFT)
      return sparkle === null ? [] : [sparkle]
    })

    if (fired.length === 0) return
    setSparkles((current) => [...current, ...fired])
  }, [view.progress, spines])

  /**
   * 전체 완성에서 인계까지 0.8초 (§5.8).
   *
   * `finale` is set once per sheet of paper, so this runs once: no progress in
   * the dependency list, and therefore no way for a child who keeps drawing to
   * push the handover further away.
   */
  useEffect(() => {
    if (finale === null) return

    const timer = window.setTimeout(() => handover.current?.(), PICTURE_HANDOVER_MS)
    return () => window.clearTimeout(timer)
  }, [finale])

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

    // 첫 궤적 한 번만 (§5.4). 어느 획이든, 가이드 위든 빈 종이든 — 아이가 그리기
    // 시작했다는 사실 하나가 화살표를 거두는 조건이다.
    if (opening && !ledger.current.started) {
      ledger.current.started = true
      onDrawStart?.()
    }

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
        {view.progress.strokes.map((stroke, index) => {
          /*
           * 이어 그릴 구간 (§5.3 ② · §5.8). Before a stroke is finished there is
           * nothing here: a stroke the child never started stays dashed to the
           * end, and that is the first of the three conditions §5.3 puts on
           * joining up at all.
           */
          const gaps =
            finale !== null
              ? (finale.gaps[index] ?? [])
              : stroke.complete
                ? gapsOf(stroke.spans)
                : []

          /*
           * 이미 이어 그린 획은 그 자리에 그대로 둔다. Handing it the picture's
           * longer animation would restart it, and a line that draws itself
           * twice reads as the app redoing the child's work.
           */
          const joining =
            finale !== null && finale.already[index] !== true
              ? 'play-crayon-join-picture'
              : 'play-crayon-join'

          return (
            <g key={index}>
              {stroke.spans.map((span, spanIndex) =>
                cutToSpan(art.strokes[index]?.d, span, `${index}-${spanIndex}`, index),
              )}
              {gaps.map((gap, gapIndex) =>
                cutToSpan(
                  art.strokes[index]?.d,
                  gap,
                  `join-${index}-${gapIndex}`,
                  index,
                  joining,
                ),
              )}
            </g>
          )
        })}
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

      {/*
       * 손그림 반짝이 (⑥). A few dingbats, not a burst of particles (§5.8, PRD
       * 4.7 과자극 방지). Each one leaves when its own animation is over, so
       * nothing here needs a clock of its own.
       */}
      <g data-testid="tracing-sparkles">
        {sparkles.map((sparkle) => (
          <g
            key={sparkle.id}
            transform={`translate(${coord(sparkle.x)} ${coord(sparkle.y)})`}
            onAnimationEnd={() =>
              setSparkles((current) => current.filter((one) => one.id !== sparkle.id))
            }
          >
            <path
              className="play-sparkle"
              strokeWidth={SPARKLE_WIDTH}
              d={
                `M 0 ${coord(-SPARKLE_GAP)} V ${coord(-SPARKLE_ARM)}` +
                ` M 0 ${coord(SPARKLE_GAP)} V ${coord(SPARKLE_ARM)}` +
                ` M ${coord(-SPARKLE_GAP)} 0 H ${coord(-SPARKLE_ARM)}` +
                ` M ${coord(SPARKLE_GAP)} 0 H ${coord(SPARKLE_ARM)}`
              }
            />
          </g>
        ))}
      </g>
    </svg>
  )
}
