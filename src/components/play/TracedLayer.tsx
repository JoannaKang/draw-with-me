import { CRAYON_WIDTH, cutToSpan, gapsOf } from './crayonMarks'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { TracedArtwork } from './TracingSurface'

/**
 * S3이 남긴 종이, S4 무대 위에 그대로 (play-loop §2.2 · §7.2 · §8.3).
 *
 * 같은 좌표, 같은 굵기, 같은 자리 — 아이가 그은 선이 화면 사이에서 커지거나 작아지지
 * 않는다 (D-43, PRD 4.7). Nothing is redrawn, tidied or re-judged here: the spans
 * are the ones the tracing judgement measured, the joined-up stretches are the
 * ones that were already joined up, and the marks are the child's own strings.
 *
 * 이어 그리기 애니메이션은 붙이지 않는다. Joining up is something that happened on
 * S3, in front of the child; replaying it on arrival would be the app drawing the
 * picture again (§5.3 ②의 세 조건).
 *
 * 그림이지 조작이 아니다 — `aria-hidden`, 손을 가로채지 않는다.
 */
export function TracedLayer({ artwork }: { artwork: TracedArtwork }) {
  return (
    <svg
      data-testid="traced-layer"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-stage-layer"
    >
      <g data-testid="traced-fill">
        {artwork.strokes.map((stroke, index) => (
          <g key={index}>
            {stroke.spans.map((span, spanIndex) =>
              cutToSpan(artwork.art.strokes[index]?.d, span, `${index}-${spanIndex}`, index),
            )}
            {stroke.complete
              ? gapsOf(stroke.spans).map((gap, gapIndex) =>
                  cutToSpan(
                    artwork.art.strokes[index]?.d,
                    gap,
                    `join-${index}-${gapIndex}`,
                    index,
                  ),
                )
              : null}
          </g>
        ))}
      </g>

      <g data-testid="traced-trail">
        {artwork.trails.map((d, index) => (
          <path key={index} className="play-crayon-stroke" strokeWidth={CRAYON_WIDTH} d={d} />
        ))}
      </g>
    </svg>
  )
}
