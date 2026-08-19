import type { ReactNode } from 'react'

import type { PropKind } from '@/lib/subjects/variations'

/**
 * The props that tell a theme's four cards apart (flows §6.7).
 *
 * A theme's tracing layer is the same in all four variations (drawing contract
 * 7), so the card picture has to carry the colouring layer too — the football,
 * the wave, the cake is the whole difference the child sees. Each prop is drawn
 * once and reused wherever the catalogue asks for it: a hat is a hat on a cat,
 * a fish and an apple.
 *
 * Placeholders in the same sense as `ThemeArt`: the line is the ink colour, the
 * wash is one point colour well under half opacity so a card never reads as a
 * finished, coloured-in example (theme-variations §2.3 P3), and quality goes up
 * in the ui round. Safety already applies (§2.5): no teeth, no claws, flames
 * are round droplets pointing upwards, and the little friend has no legs.
 */

const FILL_OPACITY = 0.3

function Prop({ kind, fill, children }: { kind: PropKind; fill: string; children: ReactNode }) {
  return (
    <svg
      data-testid={`prop-art-${kind}`}
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-full w-full text-ink"
      fill={fill}
      fillOpacity={FILL_OPACITY}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

const RED = 'var(--color-point-red)'
const PINK = 'var(--color-point-pink)'
const BLUE = 'var(--color-point-blue)'
const OLIVE = 'var(--color-point-olive)'
const MUSTARD = 'var(--color-mustard)'

const PROPS: Record<PropKind, () => ReactNode> = {
  ball: () => (
    <Prop kind="ball" fill={MUSTARD}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4v4M12 16v4M4 12h4M16 12h4" fill="none" />
      <circle cx="12" cy="12" r="3.4" />
    </Prop>
  ),

  wave: () => (
    <Prop kind="wave" fill={BLUE}>
      <path d="M2 10q4-4 8 0t8 0 4-2v6q-4 2-8 0t-8 0-4 2Z" />
      <path d="M2 18q4-4 8 0t8 0 4-2" fill="none" />
    </Prop>
  ),

  /* §2.5 S2: round droplets, pointing up, never falling on anything. */
  flames: () => (
    <Prop kind="flames" fill={MUSTARD}>
      <path d="M12 4q4 4 0 8-4-4 0-8Z" />
      <path d="M5 10q3 3 0 6-3-3 0-6Z" />
      <path d="M19 10q3 3 0 6-3-3 0-6Z" />
    </Prop>
  ),

  cake: () => (
    <Prop kind="cake" fill={PINK}>
      <path d="M4 20v-7q0-1 1-1h14q1 0 1 1v7Z" />
      <path d="M4 15q3-2 5 0t5 0 5 0" fill="none" />
      <path d="M12 12V8" fill="none" />
      <path d="M12 4q2 2 0 4-2-2 0-4Z" />
    </Prop>
  ),

  helmet: () => (
    <Prop kind="helmet" fill={BLUE}>
      <circle cx="12" cy="12" r="9" />
      <path d="M7 11q2-3 5-3" fill="none" />
      <path d="M21 13h2v3h-2" />
    </Prop>
  ),

  hat: () => (
    <Prop kind="hat" fill={RED}>
      <path d="M7 14V7q0-2 5-2t5 2v7Z" />
      <path d="M3 15q9-3 18 0-9 3-18 0Z" />
    </Prop>
  ),

  pillow: () => (
    <Prop kind="pillow" fill={PINK}>
      <path d="M3 9q9-2 18 0 2 5 0 9-9 2-18 0-2-4 0-9Z" />
      <path d="M6 12q6-1 12 0" fill="none" />
    </Prop>
  ),

  umbrella: () => (
    <Prop kind="umbrella" fill={RED}>
      <path d="M2 13q1-9 10-9t10 9q-5-3-10 0T2 13Z" />
      <path d="M12 13v6q0 2-3 2" fill="none" />
    </Prop>
  ),

  bubbles: () => (
    <Prop kind="bubbles" fill={BLUE}>
      <circle cx="9" cy="14" r="6" />
      <circle cx="18" cy="8" r="4" />
      <circle cx="19" cy="17" r="3" />
    </Prop>
  ),

  partyHat: () => (
    <Prop kind="partyHat" fill={MUSTARD}>
      <path d="M12 3 19 19H5Z" />
      <path d="M8 15q4-2 8 0" fill="none" />
      <circle cx="12" cy="3" r="1.6" />
    </Prop>
  ),

  snowflake: () => (
    <Prop kind="snowflake" fill={BLUE}>
      <path d="M12 3v18M4 8l16 8M20 8 4 16" fill="none" />
      <path d="M12 7 9 5M12 7l3-2M12 17l-3 2M12 17l3 2" fill="none" />
    </Prop>
  ),

  crown: () => (
    <Prop kind="crown" fill={MUSTARD}>
      <path d="M3 18 4 6l5 5 3-6 3 6 5-5 1 12Z" />
      <path d="M6 15q6-1.5 12 0" fill="none" />
    </Prop>
  ),

  /* The rainbow kind: the body is split into bands rather than given a prop. */
  stripes: () => (
    <Prop kind="stripes" fill={PINK}>
      <path d="M4 6q8-3 16 0v12q-8 3-16 0Z" />
      <path d="M9 4.6v14.8M14 4.6v14.8" fill="none" />
    </Prop>
  ),

  wings: () => (
    <Prop kind="wings" fill={BLUE}>
      <path d="M12 12q-4-7-10-5 1 7 10 7Z" />
      <path d="M12 12q4-7 10-5-1 7-10 7Z" />
    </Prop>
  ),

  ladder: () => (
    <Prop kind="ladder" fill={MUSTARD}>
      <path d="M5 21 8 3M13 21 16 3" fill="none" />
      <path d="M7 16h8M8 11h8M9 6h8" fill="none" />
    </Prop>
  ),

  iceCream: () => (
    <Prop kind="iceCream" fill={PINK}>
      <path d="M6 10q0-6 6-6t6 6Z" />
      <path d="M6 10h12l-6 11Z" />
    </Prop>
  ),

  star: () => (
    <Prop kind="star" fill={MUSTARD}>
      <path d="M12 3l2.6 5.8L21 9.6l-4.6 4.4 1.2 6.2L12 17.3 6.4 20.2l1.2-6.2L3 9.6l6.4-.8Z" />
    </Prop>
  ),

  flower: () => (
    <Prop kind="flower" fill={PINK}>
      <circle cx="12" cy="5" r="3.4" />
      <circle cx="17.5" cy="9" r="3.4" />
      <circle cx="15.4" cy="15" r="3.4" />
      <circle cx="8.6" cy="15" r="3.4" />
      <circle cx="6.5" cy="9" r="3.4" />
      <circle cx="12" cy="10.5" r="2.6" />
      <path d="M12 17v5" fill="none" />
    </Prop>
  ),

  /* §2.5 S1: a face is smiling or blank, and this one is the smile itself. */
  smile: () => (
    <Prop kind="smile" fill={RED}>
      <circle cx="8" cy="9" r="1.4" fill="currentColor" fillOpacity="1" stroke="none" />
      <circle cx="16" cy="9" r="1.4" fill="currentColor" fillOpacity="1" stroke="none" />
      <path d="M7 14q5 5 10 0" fill="none" />
    </Prop>
  ),

  /* No legs, no antennae — round beads and a smile (theme-variations §3.7). */
  caterpillar: () => (
    <Prop kind="caterpillar" fill={OLIVE}>
      <circle cx="6" cy="15" r="4" />
      <circle cx="12" cy="14" r="4" />
      <circle cx="18" cy="12" r="4.6" />
      <circle cx="19.4" cy="11" r="0.9" fill="currentColor" fillOpacity="1" stroke="none" />
      <path d="M17 14q2 1.6 4 0" fill="none" />
    </Prop>
  ),

  leaf: () => (
    <Prop kind="leaf" fill={OLIVE}>
      <path d="M12 20q-2-8 8-13 2 9-8 13Z" />
      <path d="M12 20 4 6" fill="none" />
    </Prop>
  ),

  seeds: () => (
    <Prop kind="seeds" fill={OLIVE}>
      <circle cx="12" cy="12" r="8" />
      <path d="M9 9.5h1M13 9h1M11 12.5h1M15 12h1M10 15h1M14 15h1" fill="none" />
    </Prop>
  ),

  pot: () => (
    <Prop kind="pot" fill={RED}>
      <path d="M4 8h16l-2 12H6Z" />
      <path d="M3 8h18" fill="none" />
    </Prop>
  ),

  wateringCan: () => (
    <Prop kind="wateringCan" fill={BLUE}>
      <path d="M6 9h10v10q0 1-1 1H7q-1 0-1-1Z" />
      <path d="M16 12l5-4-1 8Z" />
      <path d="M8 9q0-3 3-3" fill="none" />
    </Prop>
  ),

  butterfly: () => (
    <Prop kind="butterfly" fill={PINK}>
      <path d="M11.5 11q-4-5-7-2.5t1 6q3 1.5 6-1Z" />
      <path d="M12.5 11q4-5 7-2.5t-1 6q-3 1.5-6-1Z" />
      <path d="M11.5 14q-3.5 0-4.5 3t3.5 2.5q2-.5 2-3Z" />
      <path d="M12.5 14q3.5 0 4.5 3t-3.5 2.5q-2-.5-2-3Z" />
      <path d="M12 8v11" fill="none" />
    </Prop>
  ),
}

/**
 * Always `aria-hidden`, like `ThemeArt`: the card is named by the two names
 * printed under the drawing, so the picture must not say it a third time.
 */
export function PropArt({ kind }: { kind: PropKind }) {
  const Drawing = PROPS[kind]

  return <Drawing />
}
