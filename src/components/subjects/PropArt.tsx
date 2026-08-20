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
 * **Size is part of the drawing** (§6.7 rule 2 / D-28, carried over by decision
 * 036): a prop has to take up a third of the card or more, because telling
 * small badges apart is a precision task for a two-year-old (PRD 2). The card
 * gives the prop a quarter of the picture (a half-square in the corner), so the
 * size is made up here in two ways — every prop is drawn to the edge of its
 * own box, and the box is then grown from the corner it is pinned to, which
 * pushes the drawing into the picture without moving the corner it sits in.
 * "카드 면적"은 카드가 아니라 **카드의 그림 칸**으로 읽는다: 카드에는 두 줄의 이름이
 * 함께 실려서, 이름까지 포함한 넓이의 1/3은 소재 자신보다 큰 소품을 뜻하게 되고 그것은
 * C4(소품은 몸통을 가리지 않는다)와 정면으로 부딪힌다.
 *
 * The line is the ink colour, the wash is one point colour well under half
 * opacity so a card never reads as a finished, coloured-in example
 * (theme-variations §2.3 P3). Safety applies (§2.5): no teeth, no claws, flames
 * are round droplets pointing upwards, and the little friend has no legs.
 */

const FILL_OPACITY = 0.3

/**
 * 1/3 규칙을 만드는 배율 (§6.7 P2).
 *
 * The card pins this box to the bottom-right corner of the picture at half its
 * side. Growing it from that same corner keeps the prop in its corner while the
 * drawing itself reaches 0.5 × 1.3 ≈ 0.65 of the picture's side — over a third
 * of the picture by area, which is what the rule asks for.
 */
const CARD_SHARE = 'origin-bottom-right scale-[1.4]'

function Prop({ kind, fill, children }: { kind: PropKind; fill: string; children: ReactNode }) {
  return (
    <svg
      data-testid={`prop-art-${kind}`}
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`h-full w-full text-ink ${CARD_SHARE}`}
      fill={fill}
      fillOpacity={FILL_OPACITY}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

/** A dot that stays solid ink while the shape around it is a pale wash. */
function Dot({ cx, cy, r = 1.2 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="currentColor" fillOpacity="1" stroke="none" />
}

const RED = 'var(--color-point-red)'
const PINK = 'var(--color-point-pink)'
const BLUE = 'var(--color-point-blue)'
const OLIVE = 'var(--color-point-olive)'
const MUSTARD = 'var(--color-mustard)'

const PROPS: Record<PropKind, () => ReactNode> = {
  ball: () => (
    <Prop kind="ball" fill={MUSTARD}>
      <circle cx="12" cy="12" r="10.3" />
      <path d="M 12 7.4 L 15.4 9.9 L 14.1 13.9 L 9.9 13.9 L 8.6 9.9 Z" />
      <path
        d={
          'M 12 7.4 L 12 1.8 M 15.4 9.9 L 20.8 8.2 M 14.1 13.9 L 17.4 20.4' +
          ' M 9.9 13.9 L 6.6 20.4 M 8.6 9.9 L 3.2 8.2'
        }
        fill="none"
      />
    </Prop>
  ),

  wave: () => (
    <Prop kind="wave" fill={BLUE}>
      <path
        d={
          'M 1.6 5.6 C 5 1.2 8.4 9.6 12 5.6 C 15.6 1.6 19 8.6 22.4 4.2' +
          ' L 22.4 20.4 C 19 23.8 15.6 17.4 12 21.4 C 8.4 25 5 17.4 1.6 21.4 Z'
        }
      />
      <path d="M 1.6 13.4 C 5 9 8.4 17.4 12 13.4 C 15.6 9.4 19 16.4 22.4 12" fill="none" />
    </Prop>
  ),

  /* §2.5 S2: round droplets, pointing up, never falling on anything. */
  flames: () => (
    <Prop kind="flames" fill={MUSTARD}>
      <path
        d={
          'M 12 1.8 C 12.6 5.4 16.2 7.4 16.2 11.4 C 16.2 14.4 14.3 16.4 12 16.4' +
          ' C 9.7 16.4 7.8 14.4 7.8 11.4 C 7.8 7.4 11.4 5.4 12 1.8 Z'
        }
      />
      <path
        d={
          'M 3.8 9.6 C 4.2 12.2 6.6 13.8 6.6 16.6 C 6.6 19.4 5.4 21.6 3.8 21.6' +
          ' C 2.2 21.6 1 19.4 1 16.6 C 1 13.8 3.4 12.2 3.8 9.6 Z'
        }
      />
      <path
        d={
          'M 20.2 9.6 C 20.6 12.2 23 13.8 23 16.6 C 23 19.4 21.8 21.6 20.2 21.6' +
          ' C 18.6 21.6 17.4 19.4 17.4 16.6 C 17.4 13.8 19.8 12.2 20.2 9.6 Z'
        }
      />
    </Prop>
  ),

  cake: () => (
    <Prop kind="cake" fill={PINK}>
      <path
        d={
          'M 1.8 22.3 L 1.8 11.8 C 1.8 10.6 2.6 10 3.8 10 L 20.2 10' +
          ' C 21.4 10 22.2 10.6 22.2 11.8 L 22.2 22.3 Z'
        }
      />
      <path d="M 1.8 14.6 C 5.2 11.6 8.6 17.2 12 14.4 C 15.4 11.6 19 17 22.2 14.2" fill="none" />
      <path d="M 12 9.8 L 12 5" fill="none" />
      <path d="M 12 1.4 C 14 3.4 14 5 12 5.6 C 10 5 10 3.4 12 1.4 Z" />
    </Prop>
  ),

  helmet: () => (
    <Prop kind="helmet" fill={BLUE}>
      <path
        d={
          'M 1.8 14.6 C 1.8 7.2 6.4 2 12 2 C 17.6 2 22.2 7.2 22.2 14.6' +
          ' C 22.2 17.2 21.6 19.6 20.4 21.6 L 3.6 21.6 C 2.4 19.6 1.8 17.2 1.8 14.6 Z'
        }
      />
      <path d="M 3.2 14.8 C 7 11.2 17 11.2 20.8 14.8" fill="none" />
      <path d="M 8.4 6 C 10.6 4.6 13.4 4.6 15.6 6" fill="none" />
    </Prop>
  ),

  hat: () => (
    <Prop kind="hat" fill={RED}>
      <path d="M 5.4 14.6 L 5.4 4.6 C 5.4 2.4 8.4 1.6 12 1.6 C 15.6 1.6 18.6 2.4 18.6 4.6 L 18.6 14.6 Z" />
      <path d="M 1.6 17.4 C 8.2 13 16 13 22.4 17.4 C 16 21.6 8 21.6 1.6 17.4 Z" />
      <path d="M 5.6 11.6 C 9.6 10.2 14.4 10.2 18.4 11.6" fill="none" />
    </Prop>
  ),

  pillow: () => (
    <Prop kind="pillow" fill={PINK}>
      <path
        d={
          'M 2 5.6 C 8.6 3.4 15.4 3.4 22 5.6 C 23.2 11 23.2 15 22 20.4' +
          ' C 15.4 22.6 8.6 22.6 2 20.4 C 0.8 15 0.8 11 2 5.6 Z'
        }
      />
      <path d="M 5.6 13 C 10.6 11.8 15.8 11.8 20.2 13" fill="none" />
    </Prop>
  ),

  umbrella: () => (
    <Prop kind="umbrella" fill={RED}>
      <path
        d={
          'M 1.6 13.8 C 1.8 6.8 6.4 1.8 12 1.8 C 17.6 1.8 22.2 6.8 22.4 13.8' +
          ' C 21 10.8 19.2 10.8 17.8 13.8 C 16.4 10.6 14 10.6 12.4 13.8' +
          ' C 11 10.6 8.6 10.6 7 13.8 C 5.4 10.8 3.2 10.8 1.6 13.8 Z'
        }
      />
      <path d="M 12 13.8 L 12 19.6 C 12 22 10 23 8.4 22.2" fill="none" />
    </Prop>
  ),

  bubbles: () => (
    <Prop kind="bubbles" fill={BLUE}>
      <circle cx="8.6" cy="15.2" r="7.2" />
      <circle cx="18" cy="6.8" r="4.6" />
      <circle cx="19.6" cy="18.4" r="3.5" />
    </Prop>
  ),

  partyHat: () => (
    <Prop kind="partyHat" fill={MUSTARD}>
      <path d="M 12 4.2 L 21.4 21.6 L 2.6 21.6 Z" />
      <path d="M 6.6 15.8 C 10 13.8 14 13.8 17.4 15.8 M 8.8 10.2 C 10.6 9 13.4 9 15.2 10.2" fill="none" />
      <circle cx="12" cy="2.4" r="1.9" />
    </Prop>
  ),

  snowflake: () => (
    <Prop kind="snowflake" fill={BLUE}>
      <path d="M 12 1.5 L 12 22.5 M 1.9 6.2 L 22.1 17.8 M 22.1 6.2 L 1.9 17.8" fill="none" />
      <path
        d={
          'M 12 5.8 L 8.8 3.9 M 12 5.8 L 15.2 3.9 M 12 18.2 L 8.8 20.1 M 12 18.2 L 15.2 20.1' +
          ' M 6.2 8.9 L 5.6 5.2 M 6.2 8.9 L 2.5 9.5 M 17.8 15.1 L 18.4 18.8 M 17.8 15.1 L 21.5 14.5' +
          ' M 17.8 8.9 L 18.4 5.2 M 17.8 8.9 L 21.5 9.5 M 6.2 15.1 L 5.6 18.8 M 6.2 15.1 L 2.5 14.5'
        }
        fill="none"
      />
    </Prop>
  ),

  crown: () => (
    <Prop kind="crown" fill={MUSTARD}>
      <path d="M 1.8 21.6 L 3 4.8 L 8.4 11.4 L 12 2 L 15.6 11.4 L 21 4.8 L 22.2 21.6 Z" />
      <path d="M 5 17.2 C 10 15.8 14 15.8 19 17.2" fill="none" />
      <Dot cx={12} cy={19} r={1} />
    </Prop>
  ),

  /* The rainbow kind: the body is split into bands rather than given a prop. */
  stripes: () => (
    <Prop kind="stripes" fill={PINK}>
      <path d="M 1.8 4.2 C 8.4 1.2 15.6 1.2 22.2 4.2 L 22.2 19.8 C 15.6 22.8 8.4 22.8 1.8 19.8 Z" />
      <path d="M 8.6 2.3 L 8.6 21.7 M 15.4 2.3 L 15.4 21.7" fill="none" />
    </Prop>
  ),

  wings: () => (
    <Prop kind="wings" fill={BLUE}>
      <path d="M 12 13.8 C 8 3.4 3.2 1.4 2.2 4.8 C 1.2 9.6 4.4 19.6 11.6 21.8 Z" />
      <path d="M 12 13.8 C 16 3.4 20.8 1.4 21.8 4.8 C 22.8 9.6 19.6 19.6 12.4 21.8 Z" />
    </Prop>
  ),

  ladder: () => (
    <Prop kind="ladder" fill={MUSTARD}>
      <path d="M 2.4 22.4 L 5.6 1.6 M 18.4 22.4 L 21.6 1.6" fill="none" />
      <path
        d="M 3 18.4 L 19 18.4 M 3.8 13.4 L 19.8 13.4 M 4.6 8.4 L 20.6 8.4 M 5.3 3.4 L 21.3 3.4"
        fill="none"
      />
    </Prop>
  ),

  iceCream: () => (
    <Prop kind="iceCream" fill={PINK}>
      <path d="M 2.6 10 C 2.6 3.6 6.8 1.4 12 1.4 C 17.2 1.4 21.4 3.6 21.4 10 Z" />
      <path d="M 2.6 10 L 21.4 10 L 12 22.5 Z" />
      <path d="M 6.6 15.2 C 9.4 16.2 14.6 16.2 17.4 15.2" fill="none" />
    </Prop>
  ),

  star: () => (
    <Prop kind="star" fill={MUSTARD}>
      <path
        d={
          'M 12 1.5 L 15.4 8.6 L 22.5 9.7 L 17.3 14.9 L 18.6 22.3 L 12 18.8' +
          ' L 5.4 22.3 L 6.7 14.9 L 1.5 9.7 L 8.6 8.6 Z'
        }
      />
    </Prop>
  ),

  flower: () => (
    <Prop kind="flower" fill={PINK}>
      <path
        d={
          'M 16.4 11.2 C 27 10.7 19 24.4 14.2 15 C 20 23.9 4 23.9 9.8 15' +
          ' C 5 24.4 -3 10.7 7.6 11.2 C -3 11.7 5 -2 9.8 7.4' +
          ' C 4 -1.5 20 -1.5 14.2 7.4 C 19 -2 27 11.7 16.4 11.2 Z'
        }
      />
      <circle cx="12" cy="11.2" r="4.2" />
    </Prop>
  ),

  /* §2.5 S1: a face is smiling or blank, and this one is the smile itself. */
  smile: () => (
    <Prop kind="smile" fill={RED}>
      <Dot cx={7.6} cy={3.8} r={2.2} />
      <Dot cx={16.4} cy={3.8} r={2.2} />
      <circle cx="3.6" cy="12.6" r="2.2" />
      <circle cx="20.4" cy="12.6" r="2.2" />
      <path d="M 5.2 11 C 8.6 24 15.4 24 18.8 11" fill="none" />
    </Prop>
  ),

  /* No legs, no antennae — round beads and a smile (theme-variations §3.7). */
  caterpillar: () => (
    <Prop kind="caterpillar" fill={OLIVE}>
      <circle cx="4.2" cy="18.2" r="3" />
      <circle cx="9.4" cy="16.2" r="3.8" />
      <circle cx="15" cy="12.6" r="4.4" />
      <circle cx="18.8" cy="6.4" r="4.6" />
      <Dot cx={20.2} cy={5} r={1} />
      <path d="M 16.4 7.6 C 18 9.4 20.4 9.2 21.6 7.4" fill="none" />
    </Prop>
  ),

  leaf: () => (
    <Prop kind="leaf" fill={OLIVE}>
      <path d="M 1.8 22 C 0.6 12 7.6 2.4 21.6 1.6 C 22.8 13.4 15.6 21.6 1.8 22 Z" />
      <path d="M 1.8 22 C 7.4 15.6 13.6 9.4 20.4 4.6" fill="none" />
    </Prop>
  ),

  seeds: () => (
    <Prop kind="seeds" fill={OLIVE}>
      <circle cx="12" cy="12" r="10.3" />
      <path d="M 12 7.4 C 13.3 8.7 13.3 10.9 12 11.8 C 10.7 10.9 10.7 8.7 12 7.4 Z" />
      <path d="M 7.6 12.6 C 8.9 13.9 8.9 16.1 7.6 17 C 6.3 16.1 6.3 13.9 7.6 12.6 Z" />
      <path d="M 16.4 12.6 C 17.7 13.9 17.7 16.1 16.4 17 C 15.1 16.1 15.1 13.9 16.4 12.6 Z" />
    </Prop>
  ),

  pot: () => (
    <Prop kind="pot" fill={RED}>
      <path d="M 1.8 3 C 8.2 2 15.8 2 22.2 3 L 21.4 7.2 C 15.2 8.2 8.6 8.2 2.6 7.2 Z" />
      <path d="M 3.2 7.4 C 9 8.2 15 8.2 20.8 7.4 L 18.4 22 C 14 22.8 10 22.8 5.6 22 Z" />
    </Prop>
  ),

  wateringCan: () => (
    <Prop kind="wateringCan" fill={BLUE}>
      <path d="M 1.6 8.8 L 14.4 8.8 L 13.4 21.6 C 9.4 22.6 6 22.6 2.6 21.6 Z" />
      <path d="M 14.4 12 L 22.4 5.8 L 21.2 16.8 Z" />
      <path d="M 3.4 8.6 C 3.4 2.8 7.8 1.4 10.8 3.4" fill="none" />
    </Prop>
  ),

  butterfly: () => (
    <Prop kind="butterfly" fill={PINK}>
      <path
        d={
          'M 11 9.5 C 9.2 5 5.8 2.2 3.4 2.8 C 1 3.4 0.6 6.4 2.2 9.2' +
          ' C 3.8 12 7.4 13.4 10.6 12.6 Z'
        }
      />
      <path
        d={
          'M 13 9.5 C 14.8 5 18.2 2.2 20.6 2.8 C 23 3.4 23.4 6.4 21.8 9.2' +
          ' C 20.2 12 16.6 13.4 13.4 12.6 Z'
        }
      />
      <path
        d={
          'M 10.7 13.6 C 7.8 13.4 4.8 14.8 4 17.2 C 3.2 19.6 4.8 21.6 7.2 21' +
          ' C 9.6 20.4 10.6 17.6 11 14.8 Z'
        }
      />
      <path
        d={
          'M 13.3 13.6 C 16.2 13.4 19.2 14.8 20 17.2 C 20.8 19.6 19.2 21.6 16.8 21' +
          ' C 14.4 20.4 13.4 17.6 13 14.8 Z'
        }
      />
      <path
        d={
          'M 12 5.6 C 13 5.6 13.7 6.6 13.6 7.8 C 13.5 9 13.2 9.8 13.1 10.8' +
          ' C 12.9 13.8 12.9 17.4 12.5 19.8 C 12.35 21 11.65 21 11.5 19.8' +
          ' C 11.1 17.4 11.1 13.8 10.9 10.8 C 10.8 9.8 10.5 9 10.4 7.8' +
          ' C 10.3 6.6 11 5.6 12 5.6 Z'
        }
      />
      <path d="M 11.5 6 C 10.4 3.8 9 2.4 7.6 1.8 M 12.5 6 C 13.6 3.8 15 2.4 16.4 1.8" fill="none" />
      <Dot cx={7.4} cy={1.6} r={0.8} />
      <Dot cx={16.6} cy={1.6} r={0.8} />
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
