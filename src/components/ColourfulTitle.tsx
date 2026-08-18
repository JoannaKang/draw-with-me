/**
 * Title lettering with the colour rotation from the tone & manner guide (§4):
 * vintage red → deep green → muted blue → mustard, one colour per character.
 * Allowed exactly once per screen.
 *
 * The dictionary string is never touched — the split happens at render time, so
 * it works for both "그려봐" and "Draw With Me". Spaces keep their slot but do
 * not consume a colour, which keeps each word starting predictably. The whole
 * string stays available to assistive tech via aria-label.
 */
const LETTER_COLOURS = [
  'text-point-red',
  'text-anchor',
  'text-point-blue',
  'text-mustard',
] as const

export function ColourfulTitle({ text, className }: { text: string; className?: string }) {
  let colourIndex = 0

  return (
    <h1 className={className} aria-label={text}>
      <span aria-hidden="true">
        {[...text].map((character, index) => {
          if (character === ' ') {
            return <span key={index}> </span>
          }

          const colour = LETTER_COLOURS[colourIndex % LETTER_COLOURS.length]
          colourIndex += 1

          return (
            <span key={index} className={colour}>
              {character}
            </span>
          )
        })}
      </span>
    </h1>
  )
}
