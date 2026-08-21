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
 *
 * 종이 밖 슬롯 하나 (`overlay`, 결정 043). 종이가 화면 가운데 서면 좌우에 여백이 남고,
 * D-43은 그 여백을 무대에 걸치는 것들의 자리로 지목했다. 종이 안이 아닌 이유는 하나다:
 * 무대 위는 아이가 그리는 자리이고, 그 위에 글자를 얹으면 아이의 그림을 덮는다 (PRD 4.7).
 *
 * 4라운드에 종이가 19:10으로 넓어지면서 **지금은 아무도 들어 있지 않다** — 여백이 화면마다
 * 21~147px로 갈리기 때문이다. 첫 입주자였던 S4의 「움직여 봐!」는 종이 안, 도안이 닿지 않는
 * 오른쪽 띠로 옮겼다 (`play-paper-corner-label`).
 */
export function PlayStage({
  children,
  tools,
  overlay,
}: {
  /** The stage layers — guide, the child's strokes, colouring, animation. */
  children?: ReactNode
  /** What the tool strip holds on this screen. The strip keeps its height empty. */
  tools?: ReactNode
  /** 종이 밖, 무대 오른쪽 여백에 얹히는 것. 종이의 `overflow: hidden` 밖이다. */
  overlay?: ReactNode
}) {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <div
        data-testid="play-neutral-band"
        aria-hidden="true"
        className="play-neutral-band shrink-0"
      />

      <div className="play-stage-fit">
        <div className="play-stage-frame">
          <div data-testid="play-stage" className="play-stage-paper">
            {children}
          </div>

          {overlay === undefined || overlay === null ? null : (
            <div data-testid="play-stage-overlay" className="play-stage-overlay">
              {overlay}
            </div>
          )}
        </div>
      </div>

      <div data-testid="play-tool-strip" className="play-tool-strip shrink-0">
        {tools}
      </div>
    </div>
  )
}
