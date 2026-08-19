import type { ReactNode } from 'react'

import type { ThemeSlug } from '@/lib/subjects/themes'

/**
 * The eight theme drawings (flows §6.5).
 *
 * The child's only cue for choosing is the picture, so each one has to be
 * recognisable with the words covered up: one closed shape plus a few big
 * curves, the way the plans themselves are drawn (PRD 4.1).
 *
 * Safety runs through all eight (theme-variations §2.5): no teeth, no claws,
 * no bared faces — every face here is smiling or blank.
 *
 * These are placeholders in the sense that quality goes up in the ui round, not
 * in the sense that they are missing: colour comes from the tokens, the line is
 * the ink colour, and the fill is one point colour held well under half opacity
 * so the card never reads as a finished, coloured-in example (§2.3 P3).
 */

const FILL_OPACITY = 0.3

function Art({ slug, fill, children }: { slug: ThemeSlug; fill: string; children: ReactNode }) {
  return (
    <svg
      data-testid={`theme-art-${slug}`}
      aria-hidden="true"
      viewBox="0 0 48 48"
      className="h-full w-full text-ink"
      fill={fill}
      fillOpacity={FILL_OPACITY}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

/** A dot that stays solid ink while the body around it is a pale wash. */
function Dot({ cx, cy }: { cx: number; cy: number }) {
  return <circle cx={cx} cy={cy} r="1.3" fill="currentColor" fillOpacity="1" stroke="none" />
}

function Dinosaur() {
  return (
    <Art slug="dinosaur" fill="var(--color-point-olive)">
      <path d="M11 30q0-9 11-9t11 9q0 8-11 8T11 30Z" />
      <path d="M11 31q-6 1-9 8" />
      <path d="M31 24q4-2 5-6" />
      <circle cx="37" cy="16" r="6" />
      <path d="M15 24l3-4 3 4 3-4 3 4" fill="none" />
      <path d="M17 37v6M28 37v6" fill="none" />
      <Dot cx={39} cy={14} />
      <path d="M34 19q2 1 4 0" fill="none" />
    </Art>
  )
}

function Cat() {
  return (
    <Art slug="cat" fill="var(--color-point-pink)">
      <path d="M14 17 12 7l9 5" />
      <path d="M34 17 36 7l-9 5" />
      <circle cx="24" cy="27" r="12" />
      <Dot cx={19} cy={25} />
      <Dot cx={29} cy={25} />
      <path d="M20 31q4 3 8 0" fill="none" />
      <path d="M11 27 4 25M11 30l-7 3M37 27l7-2M37 30l7 3" fill="none" />
    </Art>
  )
}

function Dog() {
  return (
    <Art slug="dog" fill="var(--color-mustard)">
      <ellipse cx="10" cy="25" rx="4.5" ry="8.5" />
      <ellipse cx="38" cy="25" rx="4.5" ry="8.5" />
      <ellipse cx="24" cy="26" rx="13" ry="12" />
      <ellipse cx="24" cy="31" rx="6.5" ry="5" />
      <Dot cx={19} cy={23} />
      <Dot cx={29} cy={23} />
      <circle cx="24" cy="29" r="1.8" fill="currentColor" fillOpacity="1" stroke="none" />
      <path d="M24 31v2M21 35q3 2 6 0" fill="none" />
    </Art>
  )
}

function Fish() {
  return (
    <Art slug="fish" fill="var(--color-point-blue)">
      <path d="M14 24q6-11 17-11t11 11q0 11-11 11T14 24Z" />
      <path d="M14 24 4 16v16Z" />
      <path d="M27 14q4-6 8-3" fill="none" />
      <path d="M20 18q3 6 0 12" fill="none" />
      <Dot cx={35} cy={21} />
    </Art>
  )
}

function Car() {
  return (
    <Art slug="car" fill="var(--color-point-red)">
      <path d="M5 33v-6q0-2 2-2h3l5-7q1-1 2-1h14q1 0 2 1l5 7h3q2 0 2 2v6Z" />
      <path d="M17 18v7M31 18v7" fill="none" />
      <circle cx="15" cy="34" r="5" />
      <circle cx="33" cy="34" r="5" />
    </Art>
  )
}

function Butterfly() {
  return (
    <Art slug="butterfly" fill="var(--color-point-pink)">
      <path d="M23 20q-8-9-14-5t2 12q6 3 12-2Z" />
      <path d="M25 20q8-9 14-5t-2 12q-6 3-12-2Z" />
      <path d="M23 26q-7 0-9 6t7 5q4-1 4-6Z" />
      <path d="M25 26q7 0 9 6t-7 5q-4-1-4-6Z" />
      <path d="M24 15v22" fill="none" />
      <path d="M24 15q-2-5-6-6M24 15q2-5 6-6" fill="none" />
    </Art>
  )
}

function Apple() {
  return (
    <Art slug="apple" fill="var(--color-point-red)">
      <path d="M24 17c-5-6-15-3-15 8s8 18 15 18 15-7 15-18-10-14-15-8Z" />
      <path d="M24 17q0-6 2-9" fill="none" />
      <path d="M26 10q6-5 9 0-5 5-9 0Z" />
    </Art>
  )
}

function Flower() {
  return (
    <Art slug="flower" fill="var(--color-mustard)">
      <circle cx="24" cy="11" r="6.5" />
      <circle cx="34" cy="18" r="6.5" />
      <circle cx="30" cy="29" r="6.5" />
      <circle cx="18" cy="29" r="6.5" />
      <circle cx="14" cy="18" r="6.5" />
      <circle cx="24" cy="21" r="5" />
      <path d="M24 30v15" fill="none" />
      <path d="M24 38q7-5 9 0-5 4-9 0Z" />
    </Art>
  )
}

const ART: Record<ThemeSlug, () => ReactNode> = {
  dinosaur: Dinosaur,
  cat: Cat,
  dog: Dog,
  fish: Fish,
  car: Car,
  butterfly: Butterfly,
  apple: Apple,
  flower: Flower,
}

/**
 * Always `aria-hidden`: the card's accessible name is carried by the two names
 * printed under the drawing, so announcing the picture too would say it twice.
 */
export function ThemeArt({ slug }: { slug: ThemeSlug }) {
  const Drawing = ART[slug]

  return <Drawing />
}
