import { GUIDE_WIDTH } from '@/lib/subjects/tracing'
import type { CoverageSpan } from '@/lib/tracing/judgement'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * 무대 위 크레용 자국의 공용 기하 (play-loop §4 · §5.3 · §6.5).
 *
 * S3의 따라 그리기와 S4의 자유 낙서는 **같은 크레용**이고, S4는 S3이 남긴 것을 그대로
 * 다시 그린다(§2.2). 그래서 "자국을 어떻게 그리는가"는 한 곳에 있다 — 굵기가 화면
 * 사이에서 달라지면 그것은 더 이상 아이가 그은 선이 아니다 (PRD 4.7).
 */

/** 아이 획의 굵기 = 가이드 굵기 W (play-loop §4) — 지나가면 밴드가 정확히 덮인다. */
export const CRAYON_WIDTH = GUIDE_WIDTH

/** 이 아래로 짧은 구간은 dasharray 반올림에서 사라진다 — 그릴 것이 없다. */
const GAP_EPSILON = 1e-4

/** 무대 좌표 소수 1자리 = 0.05mm 남짓. 궤적 path 문자열이 길어지는 것만 막는다. */
export const coord = (value: number): string => String(Math.round(value * 10) / 10)

/** dasharray는 pathLength 1 기준의 비율이라 자릿수가 다르다. */
const ratio = (value: number): string => String(Math.round(value * 1e4) / 1e4)

export const moveTo = (point: StagePoint): string => `M ${coord(point.x)} ${coord(point.y)}`
export const lineTo = (point: StagePoint): string => ` L ${coord(point.x)} ${coord(point.y)}`

/**
 * 가이드 path 한 벌을 구간 하나만큼 잘라 크레용으로 다시 그린다 (결정 041).
 *
 * `pathLength=1` makes the dash pattern a fraction of the stroke, so the piece
 * lies on exactly the centre line the judgement measured — there is no second
 * geometry that could drift from it. A join carries the class that draws it on
 * from its own start, which is why joining up looks like a line still being
 * drawn rather than a result being swapped in (§5.3 ②).
 */
export function cutToSpan(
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
 * The spans a judge hands back are sorted and disjoint, so the gaps between them
 * are the whole of what is left, and that is precisely what the join animation
 * draws along.
 */
export function gapsOf(spans: readonly CoverageSpan[]): CoverageSpan[] {
  const gaps: CoverageSpan[] = []
  let reached = 0

  for (const span of spans) {
    if (span.start - reached > GAP_EPSILON) gaps.push({ start: reached, end: span.start })
    reached = Math.max(reached, span.end)
  }
  if (1 - reached > GAP_EPSILON) gaps.push({ start: reached, end: 1 })

  return gaps
}
