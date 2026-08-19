import { GUIDE_WIDTH, STAGE_VIEWBOX, type TracingArt } from '@/lib/subjects/tracing'

/** The dashed spine is a tenth of the band, so it reads as texture, not as a line. */
const SPINE_WIDTH = GUIDE_WIDTH * 0.09

/**
 * The tracing guide on the stage (play-loop §4).
 *
 * Each stroke is drawn twice: a soft band of the guide width W — the 8–12 mm
 * PRD 4.1 asks for, so a child's own stroke covers it exactly — and a dashed
 * spine down its centre line, which is the line the judging actually measures
 * against (§5.1) and the dashed texture the plan calls for.
 *
 * Every stroke is rendered at once and at the same weight. Nothing here says
 * which one to draw first: order is not required of the child (§5.5), and the
 * one nudge that exists — the arrow on the anchor stroke — is a separate thing
 * that arrives with its words and leaves with them (§5.4).
 *
 * Presentational only, so `aria-hidden`: this is the paper, not a control.
 */
export function TracingGuide({ art }: { art: TracingArt }) {
  return (
    <svg
      data-testid={`tracing-guide-${art.theme}`}
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="h-full w-full"
    >
      {art.strokes.map((stroke, index) => (
        <g key={index}>
          <path className="play-guide-band" strokeWidth={GUIDE_WIDTH} d={stroke.d} />
          <path className="play-guide-spine" strokeWidth={SPINE_WIDTH} d={stroke.d} />
        </g>
      ))}
    </svg>
  )
}
