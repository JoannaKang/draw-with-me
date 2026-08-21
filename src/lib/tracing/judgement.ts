/**
 * S3 따라 그리기 판정 엔진 (play-loop §5.1 · §5.2, 결정 038 / D-44 · D-45 · D-47).
 *
 * Coordinates in, coverage out. No React, no DOM, no clock: the child's pointer
 * is somebody else's problem, and everything this module knows is the stage
 * coordinate system of `subjects/tracing` (결정 039).
 *
 * What the design asks for, in one paragraph. Every stroke of the artwork is a
 * centre line, walked into samples. Each sample carries its own allowance
 * radius — 1.5 W normally, narrowed to 0.45 D where a neighbouring centre line
 * runs within 3 W, so two strokes' allowances can meet but never overlap. A
 * pointer move is judged as the segment from the previous point to this one:
 * every sample it passes within its own radius of is covered, on every stroke
 * at once (no attribution — play-loop §5.1, "겹치는 경우"). Coverage is a set of
 * samples, so going over the same place again adds nothing. A stroke at 80% is
 * complete for good, counts as its whole length, and leaves the judgement; the
 * whole picture is complete for good at 65% of the length-weighted total **and**
 * a quarter of every stroke on its own (결정 050), and that is the signal S4
 * waits for (§5.8).
 *
 * 획 순서는 없다 (D-45): every stroke is live from the first frame to the last,
 * and the judge never asks which one the child meant.
 *
 * Nothing throws. A NaN coordinate, a stroke the path walker could not read, an
 * artwork with no strokes at all — each simply covers nothing (CLAUDE.md rule 4).
 */

import type { TracingArt } from '../subjects/tracing'
import { GUIDE_WIDTH } from '../subjects/tracing'
import {
  cumulativeLengths,
  distanceToPolyline,
  distanceToSegment,
  samplePath,
  type StagePoint,
} from './centreline'

/** 허용 반경 R = 1.5 × W — 보이는 밴드 밖으로 W만큼 더 나가도 인정 (play-loop §5.1). */
export const ALLOW_RADIUS_FACTOR = 1.5

/**
 * 인접 중심선까지의 거리 D가 3 W보다 가까우면 반경을 좁힌다.
 *
 * 3 W is the gap the plan contract guarantees between centre lines (도안 계약
 * 5항, read edge-to-edge). Below it the asset is either drawn to a different
 * reading of the contract or is a junction (결정 039), and either way the
 * narrowing takes over rather than the judgement breaking.
 */
export const NARROW_DISTANCE_FACTOR = 3

/** 좁혀진 반경 R = 0.45 × D — 0.45 + 0.45 < 1이라 두 획의 영역이 겹치지 않는다. */
export const NARROW_RADIUS_FACTOR = 0.45

/**
 * 획 완성 임계 — 여기 닿으면 나머지가 이어 그려진다 (§5.3 ②).
 *
 * 0.65 → 0.80 (결정 050). 오너가 실기기에서 본 것은 "보조가 너무 일찍 들어온다"였다:
 * 3분의 1이 남은 획이 저절로 이어지면 아이가 그은 것보다 앱이 그린 것이 더 눈에 띈다.
 * 마지막 20%만 보조가 받으면 이어 그리기는 여운으로 남고 획은 아이 것이 된다.
 */
export const STROKE_COMPLETE_FRACTION = 0.8

/**
 * 전체 완성 임계 — S4 자동 전이 (play-loop §5.8). PRD 3장 60~70%의 가운데 그대로.
 *
 * 이 값만으로는 부족하다는 것이 결정 050의 관찰이다 — `STROKE_TOUCH_FRACTION` 참고.
 */
export const TOTAL_COMPLETE_FRACTION = 0.65

/**
 * 전체 완성의 두 번째 조건 — 모든 획이 이만큼은 지나가 있어야 한다 (결정 050).
 *
 * 길이 가중만으로 판정하면 긴 획 두 개가 짧은 획들을 대신 완성시킨다: 공룡의 등과 배는
 * 합쳐서 77%라, 다리를 한 번도 건드리지 않은 아이의 화면에서 다리 두 개가 저절로
 * 그려졌다. "스스로 그린다는 느낌이 안 든다"가 오너의 말이고, 그 느낌의 원인이 이것이다.
 *
 * 25%는 획 완성(80%)보다 한참 낮다 — 요구하는 것은 완성이 아니라 **손을 댄 적이 있는가**
 * 이고, 손을 댄 획은 나머지를 이어 받을 자격이 있다 (§5.3 ②의 첫 번째 조건과 같은 규칙).
 * 그리고 막다른 길이 아니다: 아이는 언제든 크레용 통 문으로 색칠에 갈 수 있다 (D-50).
 */
export const STROKE_TOUCH_FRACTION = 0.25

/**
 * Float slack on the radius comparison, in stage units.
 *
 * A millionth of a unit is a ten-millionth of a millimetre on the target
 * device — invisible, and it exists only so that a line drawn exactly on the
 * boundary is not thrown out by the last bit of a bezier evaluation. Ties go to
 * the child (PRD 4.2).
 */
const RADIUS_EPSILON = 1e-6

export type CoverageSpan = { readonly start: number; readonly end: number }

export type StrokeProgress = {
  /**
   * 중심선 길이 중 반경 안을 궤적이 지난 비율 0..1 (중복 통과는 더하지 않음).
   *
   * Measured, not awarded: this is where the child's hand went. A complete
   * stroke stops being measured (it leaves the judgement), so `covered` freezes
   * a little above 65% rather than climbing to 1 — the "counts as 100%" of D-47
   * lives in `TracingProgress.total`, and `complete` is the flag to render off.
   */
  readonly covered: number
  /** covered가 한 번 80%에 닿으면 true로 고정(sticky). 이후 이 획은 판정에서 빠진다 */
  readonly complete: boolean
  /**
   * 채워진 구간 — 중심선 위 위치(0..1)의 병합된 구간 목록. 정렬돼 있고 서로 붙지 않는다.
   *
   * What §5.3 ① fills in as the child draws, and — for a complete stroke —
   * what §5.3 ② is joining up the gaps between.
   */
  readonly spans: readonly CoverageSpan[]
}

export type TracingProgress = {
  readonly strokes: readonly StrokeProgress[]
  /** 길이 가중 전체 커버율. complete 획은 길이 전부로 센다(D-47) */
  readonly total: number
  /** 65% + 모든 획 25%에 한 번 닿으면 true 고정(sticky) — S4 자동 전이 신호 (결정 050) */
  readonly complete: boolean
}

export type TracingJudge = {
  /** 포인터 다운 — 새 궤적 시작. 판정 변화 없음 */
  beginStroke(point: StagePoint): TracingProgress
  /** 포인터 이동 — 직전 점과 이 점을 잇는 선분을 판정 */
  extendStroke(point: StagePoint): TracingProgress
  /** 현재 진행 (판정 변화 없음) */
  progress(): TracingProgress
}

type Bounds = { minX: number; minY: number; maxX: number; maxY: number }

/** 한 획에 대해 한 번만 계산되는 것들 — 판정 중에는 바뀌지 않는다. */
type StrokePlan = {
  readonly samples: readonly StagePoint[]
  /** 샘플별 허용 반경. */
  readonly radii: readonly number[]
  /** 샘플이 대표하는 중심선 구간 (0..1 정규화, 이웃과의 중점으로 나눈다). */
  readonly spanStarts: readonly number[]
  readonly spanEnds: readonly number[]
  /** 그 구간의 길이 — 무대 단위. 전부 더하면 `length`. */
  readonly weights: readonly number[]
  readonly length: number
  readonly maxRadius: number
  readonly bounds: Bounds
}

type StrokeState = {
  readonly covered: boolean[]
  coveredLength: number
  complete: boolean
}

const EMPTY_BOUNDS: Bounds = {
  minX: Infinity,
  minY: Infinity,
  maxX: -Infinity,
  maxY: -Infinity,
}

const isDrawable = (point: StagePoint): boolean =>
  typeof point === 'object' &&
  point !== null &&
  Number.isFinite(point.x) &&
  Number.isFinite(point.y)

const boundsOf = (points: readonly StagePoint[]): Bounds =>
  points.reduce<Bounds>(
    (bounds, { x, y }) => ({
      minX: Math.min(bounds.minX, x),
      minY: Math.min(bounds.minY, y),
      maxX: Math.max(bounds.maxX, x),
      maxY: Math.max(bounds.maxY, y),
    }),
    EMPTY_BOUNDS,
  )

/**
 * 샘플별 허용 반경 — D-44의 표를 그대로.
 *
 * The nearest *other* centre line decides. At a junction the nearest other line
 * is right there and the radius all but vanishes; that is the intended
 * behaviour (결정 039 hands junctions to the judgement) and the 65% threshold
 * absorbs the handful of samples it costs.
 */
function radiiFor(
  samples: readonly StagePoint[],
  others: readonly (readonly StagePoint[])[],
): number[] {
  const base = ALLOW_RADIUS_FACTOR * GUIDE_WIDTH
  const threshold = NARROW_DISTANCE_FACTOR * GUIDE_WIDTH

  return samples.map((sample) => {
    let nearest = Infinity
    for (const other of others) {
      const distance = distanceToPolyline(sample, other)
      if (distance < nearest) nearest = distance
    }

    // Same float slack as the radius test: a neighbour exactly 3 W away is the
    // spacing the plan contract promises, and a last-bit wobble in the bezier
    // must not be what decides whether the allowance narrows there.
    if (!(nearest < threshold - RADIUS_EPSILON)) return base
    return Math.min(base, NARROW_RADIUS_FACTOR * nearest)
  })
}

function planStroke(
  samples: readonly StagePoint[],
  others: readonly (readonly StagePoint[])[],
): StrokePlan {
  const cumulative = cumulativeLengths(samples)
  const length = cumulative.length > 0 ? cumulative[cumulative.length - 1] : 0
  const radii = radiiFor(samples, others)

  const spanStarts: number[] = []
  const spanEnds: number[] = []
  const weights: number[] = []

  for (let i = 0; i < samples.length; i += 1) {
    // Each sample owns the centre line up to the midpoint of its neighbours, so
    // the owned pieces tile the stroke exactly and a run of covered samples
    // comes out as one span.
    const from = i === 0 ? 0 : (cumulative[i - 1] + cumulative[i]) / 2
    const to = i === samples.length - 1 ? length : (cumulative[i] + cumulative[i + 1]) / 2

    spanStarts.push(length > 0 ? from / length : 0)
    spanEnds.push(length > 0 ? to / length : 0)
    weights.push(to - from)
  }

  return {
    samples,
    radii,
    spanStarts,
    spanEnds,
    weights,
    length,
    maxRadius: radii.reduce((widest, radius) => Math.max(widest, radius), 0),
    bounds: boundsOf(samples),
  }
}

function spansOf(plan: StrokePlan, covered: readonly boolean[]): CoverageSpan[] {
  const spans: CoverageSpan[] = []
  let runStart: number | null = null

  for (let i = 0; i < covered.length; i += 1) {
    if (covered[i]) {
      if (runStart === null) runStart = plan.spanStarts[i]
      continue
    }
    if (runStart !== null) {
      spans.push({ start: runStart, end: plan.spanEnds[i - 1] })
      runStart = null
    }
  }

  if (runStart !== null) {
    spans.push({ start: runStart, end: plan.spanEnds[covered.length - 1] })
  }

  return spans
}

export function createTracingJudge(art: TracingArt): TracingJudge {
  const strokes = Array.isArray(art?.strokes) ? art.strokes : []
  const sampled = strokes.map((stroke) => samplePath(stroke?.d ?? ''))
  const plans = sampled.map((samples, index) =>
    planStroke(
      samples,
      sampled.filter((_, other) => other !== index),
    ),
  )

  const states: StrokeState[] = plans.map((plan) => ({
    covered: plan.samples.map(() => false),
    coveredLength: 0,
    complete: false,
  }))

  const artLength = plans.reduce((total, plan) => total + plan.length, 0)

  let previous: StagePoint | null = null
  let pictureComplete = false
  let snapshot: TracingProgress | null = null

  /** 길이 가중 전체 커버율 — 완성된 획은 길이 전부로 (D-47). */
  const totalCoverage = (): number => {
    if (artLength <= 0) return 0

    const weighted = plans.reduce(
      (total, plan, index) =>
        total + (states[index].complete ? plan.length : states[index].coveredLength),
      0,
    )
    return Math.min(1, weighted / artLength)
  }

  /**
   * 아이가 모든 획에 손을 댔는가 (결정 050).
   *
   * 길이가 없는 획은 묻지 않는다 — 읽히지 않은 경로에는 지나갈 중심선이 없고, 전체
   * 커버율에도 들어가지 않는다. 완성된 획은 이미 80%를 지났으므로 자동으로 통과한다.
   */
  const everyStrokeTouched = (): boolean =>
    plans.every((plan, index) => {
      if (!(plan.length > 0)) return true
      return states[index].coveredLength / plan.length >= STROKE_TOUCH_FRACTION
    })

  const build = (): TracingProgress => ({
    strokes: plans.map((plan, index) => ({
      covered: plan.length > 0 ? states[index].coveredLength / plan.length : 0,
      complete: states[index].complete,
      spans: spansOf(plan, states[index].covered),
    })),
    total: totalCoverage(),
    complete: pictureComplete,
  })

  const read = (): TracingProgress => {
    if (snapshot === null) snapshot = build()
    return snapshot
  }

  /**
   * 궤적 선분 하나를 모든 미완성 획에 대해 판정한다.
   *
   * Called on every pointer move, so the loop is kept off work it cannot need:
   * complete strokes are gone, samples already covered are gone, and a stroke
   * or a sample whose allowance cannot reach the segment's bounding box is
   * skipped before any distance is taken. The assets are three to five strokes
   * of some tens of samples, which is why there is no spatial index here.
   */
  const judgeSegment = (from: StagePoint, to: StagePoint): void => {
    const minX = Math.min(from.x, to.x)
    const maxX = Math.max(from.x, to.x)
    const minY = Math.min(from.y, to.y)
    const maxY = Math.max(from.y, to.y)

    let advanced = false

    for (let index = 0; index < plans.length; index += 1) {
      const state = states[index]
      if (state.complete) continue

      const plan = plans[index]
      // The box has to be at least as generous as the distance test it stands
      // in for, epsilon included, or it would quietly reject a sample sitting
      // exactly on its own radius.
      const reach = plan.maxRadius + RADIUS_EPSILON
      if (
        plan.bounds.minX > maxX + reach ||
        plan.bounds.maxX < minX - reach ||
        plan.bounds.minY > maxY + reach ||
        plan.bounds.maxY < minY - reach
      ) {
        continue
      }

      let touched = false

      for (let i = 0; i < plan.samples.length; i += 1) {
        if (state.covered[i]) continue

        const allowance = plan.radii[i] + RADIUS_EPSILON
        const sample = plan.samples[i]
        if (
          sample.x < minX - allowance ||
          sample.x > maxX + allowance ||
          sample.y < minY - allowance ||
          sample.y > maxY + allowance
        ) {
          continue
        }

        if (distanceToSegment(sample, from, to) <= allowance) {
          state.covered[i] = true
          state.coveredLength += plan.weights[i]
          touched = true
        }
      }

      if (!touched) continue
      advanced = true

      if (plan.length > 0 && state.coveredLength / plan.length >= STROKE_COMPLETE_FRACTION) {
        // Sticky, and out of the judgement from here on (play-loop §5.3 ② 3항).
        state.complete = true
      }
    }

    if (!advanced) return

    snapshot = null
    // Sticky: the picture cannot come back off a child who reached it (§5.8).
    // 두 조건이 함께 참일 때만이다 (결정 050): 길이 가중 65%이면서, 손대지 않은 획이
    // 하나도 남아 있지 않아야 한다.
    if (totalCoverage() >= TOTAL_COMPLETE_FRACTION && everyStrokeTouched()) {
      pictureComplete = true
    }
  }

  return {
    beginStroke(point) {
      previous = isDrawable(point) ? point : null
      return read()
    },

    extendStroke(point) {
      if (!isDrawable(point)) return read()

      // A move with no pointer down behind it starts the trajectory instead of
      // being dropped — the judge never refuses input.
      if (previous === null) {
        previous = point
        return read()
      }

      judgeSegment(previous, point)
      previous = point
      return read()
    },

    progress: read,
  }
}
