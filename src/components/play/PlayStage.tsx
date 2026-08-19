import type { ReactNode } from 'react'

/**
 * The artwork stage (play-loop §2.2 · decision 038 / D-43).
 *
 * Three bands under the guardian strip, and the point of the component is that
 * all three keep their size on every screen of the play loop:
 *
 *   neutral band — nothing tappable reaches down into the paper
 *   stage        — S2's reveal, S3's guide, S4's colouring, S5's animation
 *   tool strip   — empty on S2 and S3, eight crayons on S4, the same height on
 *                  all of them, so the paper is never squeezed by the palette
 *                  arriving (§2.2 reason 2)
 *
 * The child sees one sheet of paper being worked on for the whole loop rather
 * than four screens about the same drawing, and their strokes stay exactly the
 * size they drew them (PRD 4.7). All of the measurements are in globals.css.
 */
export function PlayStage({
  children,
  tools,
}: {
  /** The stage layers — guide, the child's strokes, colouring, animation. */
  children?: ReactNode
  /** What the tool strip holds on this screen. The strip keeps its height empty. */
  tools?: ReactNode
}) {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <div
        data-testid="play-neutral-band"
        aria-hidden="true"
        className="play-neutral-band shrink-0"
      />

      <div className="play-stage-fit">
        <div data-testid="play-stage" className="play-stage-paper">
          {children}
        </div>
      </div>

      <div data-testid="play-tool-strip" className="play-tool-strip shrink-0">
        {tools}
      </div>
    </div>
  )
}
