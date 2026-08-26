import type { ReactNode } from 'react'

import type { ThemeSlug } from '@/lib/subjects/themes'

/**
 * The theme drawings (flows §6.5) — the original eight and the elephant.
 *
 * The child's only cue for choosing is the picture, so each one has to be
 * recognisable with the words covered up (flows §6.4). **This is the drawing
 * that carries the species**: the tracing guide is held to three to five
 * strokes and one change of direction, so decision 039 put identity here and in
 * the colouring layer instead. Nothing on this card is traced, so nothing here
 * is bound by the plan contract — a dinosaur may have a long neck, a ridged
 * back, four legs and a smile, and it should.
 *
 * How they are drawn (tone-and-manner §3 · §5):
 * - one closed silhouette per subject wherever the body allows, so the wash
 *   reads as one sticker rather than a pile of overlapping shapes;
 * - no true circles or straight lines — every curve is a little off-balance,
 *   the way a hand draws it;
 * - the line is the ink colour, never pure black, and the fill is one point
 *   colour well under half opacity so a tile never reads as a finished,
 *   coloured-in example (theme-variations §2.3 P3).
 *
 * Safety runs through all eight (theme-variations §2.5 S1): no teeth, no claws,
 * no bared faces — every face here is smiling or blank.
 */

/**
 * 옅게 한 톤 (theme-variations §2.3 P3) — 칠해 놓은 완성 예시로 읽히지 않을 만큼.
 * 카드 그림은 어느 레이어의 것이든 이 값을 함께 쓴다.
 */
export const FILL_OPACITY = 0.3

/**
 * 테마마다 정해진 한 톤. **소재의 색이지 화면의 색이 아니다** — 같은 소재는 어느
 * 그림(테마 드로잉 · 실루엣)으로 나타나든 같은 톤을 깐다.
 */
export const THEME_TINT: Record<ThemeSlug, string> = {
  dinosaur: 'var(--color-point-olive)',
  cat: 'var(--color-point-pink)',
  dog: 'var(--color-mustard)',
  fish: 'var(--color-point-blue)',
  car: 'var(--color-point-red)',
  butterfly: 'var(--color-point-pink)',
  apple: 'var(--color-point-red)',
  flower: 'var(--color-mustard)',
  /* 물고기와 같은 파랑을 나눠 쓴다 — 둘은 서로 다른 카테고리에 있어 한 판에서 만나지
     않고, 소재 하나에 토큰 하나를 더 뽑는 것은 팔레트를 늘리는 일이다. */
  elephant: 'var(--color-point-blue)',
  /* 자동차와 같은 빨강을 나눠 쓴다 — 코끼리·물고기가 파랑을 나눈 것과 같은 판단이다.
     둘은 탈것·우주로 카테고리가 갈라져 한 판에서 만나지 않고, 소재 하나에 토큰을
     새로 뽑는 것은 팔레트를 늘리는 일이다. */
  rocket: 'var(--color-point-red)',
}

function Art({ slug, children }: { slug: ThemeSlug; children: ReactNode }) {
  return (
    <svg
      data-testid={`theme-art-${slug}`}
      aria-hidden="true"
      viewBox="0 0 48 48"
      className="h-full w-full text-ink"
      fill={THEME_TINT[slug]}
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
function Dot({ cx, cy, r = 1.3 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="currentColor" fillOpacity="1" stroke="none" />
}

/**
 * 공룡 — long neck, round body, four stubby legs, a ridged back.
 *
 * The ridge is a row of soft scallops, not spines: §2.5 S1 rules out anything
 * that reads as a tooth or a claw, and a rounded ridge still says "dinosaur"
 * to a two-year-old. The face is one eye and a smile, on a head small enough
 * that the long neck is the first thing seen.
 */
function Dinosaur() {
  return (
    <Art slug="dinosaur">
      <path
        d={
          'M 5 32.6 C 9 28.8 11.6 24.8 17.4 22.8 C 22 21.2 25.2 21 27.6 21.4' +
          ' C 27 17 28.2 12.2 31.2 9.6 C 34.2 7 39.2 7.4 41.2 10.6' +
          ' C 43.2 13.8 42 17.2 38.8 18 C 35.8 18.6 33.8 17.6 32.4 16' +
          ' C 31.4 19 31 22 31.2 25 C 31.6 29 31 32 30.4 34' +
          ' C 30.8 37.4 31 40.4 30.2 42 C 29.4 43.6 26.8 43.6 26.2 42' +
          ' C 25.6 40.4 25.8 38 26 35.6 C 23.6 36.2 21 36.4 18.6 36.2' +
          ' C 18.8 38.6 18.8 40.8 18 42.2 C 17.2 43.6 14.6 43.6 14 42.2' +
          ' C 13.4 40.8 13.4 38.4 13.4 35.6 C 10.6 35 8 34 5 32.6 Z'
        }
      />
      <path
        d={
          'M 10.5 27 C 8.8 24.8 11.9 22.4 13.6 24.6 C 12.2 21.7 16 19.9 17.4 22.8' +
          ' C 16.6 19.7 22.5 18.2 23.3 21.4 C 23.3 18.2 27.6 18.2 27.6 21.4'
        }
        fill="none"
      />
      <Dot cx={38.2} cy={12.2} />
      <path d="M 36.4 14.9 C 37.4 15.9 38.9 15.8 39.9 14.7" fill="none" />
    </Art>
  )
}

/**
 * 고양이 — a sitting cat: pointed ears, whiskers, a tail curling up the side.
 *
 * Ears and body are part of the same closed outline so the wash is one shape.
 * The whiskers reach further than the body does, which is what tells this card
 * apart from the dog's at a glance.
 */
function Cat() {
  return (
    <Art slug="cat">
      <path
        d={
          'M 15.6 12.4 C 14.4 8.6 13.8 5.6 14.6 4.2 C 15.4 3 17.4 4 20.6 6.6' +
          ' C 23.6 5.6 26.6 5.6 29.4 6.6 C 32.4 4 34.4 3 35.2 4.2' +
          ' C 36 5.6 35.4 8.6 34.2 12.4 C 36.2 15 36.6 18.6 35.2 21.4' +
          ' C 34.4 23 33.2 24.2 31.8 25 C 35.4 27 37.4 31 37.6 35.6' +
          ' C 37.8 39.6 36.4 42 33.6 42.6 C 28 43.8 20 43.8 14.6 42.6' +
          ' C 11.8 42 10.4 39.6 10.6 35.6 C 10.8 31 12.8 27 16.4 25' +
          ' C 15 24.2 13.8 23 13 21.4 C 11.6 18.6 12.2 15 15.6 12.4 Z'
        }
      />
      <path
        d="M 16.9 6.8 C 16.5 8.6 16.9 10.2 17.7 11.3 M 32.9 6.8 C 33.3 8.6 32.9 10.2 32.1 11.3"
        fill="none"
      />
      <Dot cx={19.6} cy={16.6} />
      <Dot cx={28.6} cy={16.6} />
      <path d="M 22.6 19.4 C 23.4 19 24.7 19 25.5 19.5 C 24.8 21.1 23.2 21 22.6 19.4 Z" />
      <path
        d={
          'M 24 21 L 24 22.3 M 21.3 22.6 C 22.1 23.9 23.6 23.8 24 22.3' +
          ' C 24.5 23.8 25.9 23.9 26.7 22.6'
        }
        fill="none"
      />
      <path
        d={
          'M 12.6 17.6 C 10 17 7.6 16.6 5.2 16.9 M 12.4 20.4 C 10 20.7 7.7 21.5 5.7 22.5' +
          ' M 35.5 17.6 C 38 17 40.4 16.6 42.8 16.9 M 35.6 20.4 C 38 20.7 40.3 21.5 42.3 22.5'
        }
        fill="none"
      />
      <path d="M 36.8 40.6 C 41.6 40.8 44.2 36.4 42.6 31.8" fill="none" />
      <path
        d="M 17.8 43.4 C 18.2 40.8 21.2 40.8 21.6 43.4 M 26.4 43.4 C 26.8 40.8 29.8 40.8 30.2 43.4"
        fill="none"
      />
    </Art>
  )
}

/**
 * 강아지 — a sitting puppy: long floppy ears, a round muzzle, a soft smile.
 *
 * Ears hang outside the head, so head, ears and body are one closed outline.
 * Against the cat's pointed ears and whiskers this is the "round" card of the
 * two, which is the difference a two-year-old can actually see.
 */
function Dog() {
  return (
    <Art slug="dog">
      <path
        d={
          'M 19.6 9.8 C 21.8 7.6 26.2 7.6 28.4 9.8 C 31.4 9 33.6 10.4 34 13.4' +
          ' C 36.6 15 38.4 19.6 37.4 23.6 C 36.6 26.8 34.8 27.6 33.4 26.6' +
          ' C 33.6 28.4 33 30 32 31 C 35 32.6 36.6 36 36.6 39.4' +
          ' C 36.6 42.4 35 44 32 44.2 C 27 44.6 21 44.6 16 44.2' +
          ' C 13 44 11.4 42.4 11.4 39.4 C 11.4 36 13 32.6 16 31' +
          ' C 15 30 14.4 28.4 14.6 26.6 C 13.2 27.6 11.4 26.8 10.6 23.6' +
          ' C 9.6 19.6 11.4 15 14 13.4 C 14.4 10.4 16.6 9 19.6 9.8 Z'
        }
      />
      <Dot cx={19.4} cy={17.2} />
      <Dot cx={28.6} cy={17.2} />
      <path
        d={
          'M 20.2 22.4 C 20.2 20.5 22 19.6 24 19.6 C 26.1 19.6 27.9 20.5 27.8 22.4' +
          ' C 27.7 24.8 26 26.4 24 26.4 C 22 26.4 20.3 24.8 20.2 22.4 Z'
        }
      />
      <Dot cx={24} cy={21.4} r={1.7} />
      <path
        d={
          'M 24 23 L 24 24.2 M 21.8 24.8 C 22.6 26 23.6 25.7 24 24.3' +
          ' C 24.5 25.7 25.5 26 26.3 24.8'
        }
        fill="none"
      />
      <path
        d="M 17.6 44 C 18 41.4 21 41.4 21.4 44 M 26.6 44 C 27 41.4 30 41.4 30.4 44"
        fill="none"
      />
    </Art>
  )
}

/**
 * 물고기 — a plump fish with a fanned tail, a top fin and two bubbles.
 *
 * The bubbles are the water: §2.5 S2 asks for round droplets going up rather
 * than anything pouring down, and two of them say "under the sea" without
 * adding a second subject to the tile.
 */
function Fish() {
  return (
    <Art slug="fish">
      <path
        d={
          'M 13.6 24.4 C 15.6 15.4 23.6 10.6 31.8 12 C 39 13.4 43.6 18.6 43.4 24.4' +
          ' C 43.2 30 38.8 34.8 31.8 36.2 C 23.8 37.8 15.6 33.4 13.6 24.4 Z'
        }
      />
      <path
        d={
          'M 13.6 24.4 C 10.8 21.4 7.8 18.8 4.8 17.6 C 3.9 21.8 3.9 26.6 4.8 30.8' +
          ' C 7.8 29.8 10.8 27.4 13.6 24.4 Z'
        }
      />
      <path
        d={
          'M 23.6 11.6 C 25.2 7.8 28.4 6.2 31.2 6.8 C 30.6 8.9 30.2 10.8 30 12.6' +
          ' C 28 11.9 25.8 11.6 23.6 11.6 Z'
        }
      />
      <path d="M 30.8 13.8 C 28.8 18.6 28.8 29.6 30.8 34.4" fill="none" />
      <Dot cx={36.4} cy={20.6} />
      <path d="M 39.8 26.6 C 38.4 28.4 36.4 28.8 34.8 28" fill="none" />
      <circle cx="38.6" cy="9.2" r="1.7" />
      <circle cx="42.8" cy="5.6" r="1.1" />
    </Art>
  )
}

/**
 * 자동차 — a toy car: rounded bonnet and boot, two windows, two fat wheels.
 *
 * The windows are what makes this a car rather than a hill on wheels. They can
 * only live here: the tracing layer has no room for them (a window line and the
 * floor line would fall inside the 2W gap the plan contract asks for), and the
 * colouring layer has no room either (an area that small misses the child's tap
 * target). So the tile carries the car's identity, exactly as decision 039 set
 * out. No flames, ever — §2.5 S3.
 */
function Car() {
  return (
    <Art slug="car">
      <g transform="translate(0 -2.4)">
        <path
          d={
            'M 5.8 32.4 C 5.4 28.6 6.4 26.6 8.8 26 C 10.4 25.6 11.8 25.4 13.2 25.2' +
            ' C 15.2 21 17.6 18.2 20.4 17.2 C 24.4 15.8 28.6 16.2 31.8 18' +
            ' C 34 19.2 35.8 22 37.2 25.2 C 39.4 25.6 41 26.2 42 27' +
            ' C 43.4 28.2 43.6 30.6 43 32.6 C 36 34.2 12 34.2 5.8 32.4 Z'
          }
        />
        <path
          d={
            'M 20.8 19.2 C 22.2 18.6 23.6 18.4 24.8 18.3 C 24.9 20.6 24.9 22.8 24.8 24.6' +
            ' C 22.8 24.6 20.8 24.7 19 24.8 C 19.3 22.6 20 20.7 20.8 19.2 Z'
          }
        />
        <path
          d={
            'M 26.4 18.4 C 28.2 18.6 29.8 19.1 31 19.9 C 32 21.4 32.8 23 33.4 24.7' +
            ' C 31.2 24.6 28.8 24.5 26.5 24.5 C 26.6 22.4 26.5 20.4 26.4 18.4 Z'
          }
        />
        <circle cx="14.8" cy="34.8" r="5.4" />
        <circle cx="33.4" cy="34.8" r="5.4" />
        <Dot cx={14.8} cy={34.8} r={1.5} />
        <Dot cx={33.4} cy={34.8} r={1.5} />
        <circle cx="40.8" cy="29.4" r="1.5" />
      </g>
    </Art>
  )
}

/**
 * 나비 — four wings, two spots, a body with feelers.
 *
 * Four wings rather than two: the tracing guide has to make each wing one
 * unbroken sweep of the arm, which pulls it towards a heart, and the tile is
 * where that can be answered — an upper wing reaching up and out, a smaller
 * lower one, and a spot on each side.
 */
function Butterfly() {
  return (
    <Art slug="butterfly">
      <path
        d={
          'M 22.4 19.4 C 19.4 12.4 13.8 8 9.4 8.8 C 5.4 9.6 4.4 14 6.8 18.2' +
          ' C 9.2 22.4 15.2 25 21.6 24.2 Z'
        }
      />
      <path
        d={
          'M 25.6 19.4 C 28.6 12.4 34.2 8 38.6 8.8 C 42.6 9.6 43.6 14 41.2 18.2' +
          ' C 38.8 22.4 32.8 25 26.4 24.2 Z'
        }
      />
      <path
        d={
          'M 21.8 25.8 C 17 25.6 12.4 27.6 11.2 31.2 C 10 34.6 12.4 37.4 16 36.8' +
          ' C 19.6 36.2 22 32.6 22.4 28.4 Z'
        }
      />
      <path
        d={
          'M 26.2 25.8 C 31 25.6 35.6 27.6 36.8 31.2 C 38 34.6 35.6 37.4 32 36.8' +
          ' C 28.4 36.2 26 32.6 25.6 28.4 Z'
        }
      />
      <path
        d={
          'M 24 13.8 C 25.6 13.8 26.7 15.3 26.6 17.2 C 26.5 19 26.1 20.2 25.9 21.6' +
          ' C 25.7 26 25.6 31 25 34.8 C 24.7 36.6 23.3 36.6 23 34.8' +
          ' C 22.4 31 22.3 26 22.1 21.6 C 21.9 20.2 21.5 19 21.4 17.2' +
          ' C 21.3 15.3 22.4 13.8 24 13.8 Z'
        }
      />
      <path d="M 23.2 14.4 C 21.4 10.8 19.4 8.6 17.4 7.8 M 24.8 14.4 C 26.6 10.8 28.6 8.6 30.6 7.8" fill="none" />
      <Dot cx={17.1} cy={7.5} />
      <Dot cx={30.9} cy={7.5} />
      <circle cx="13.4" cy="15.4" r="2.4" />
      <circle cx="34.6" cy="15.4" r="2.4" />
      <circle cx="16.6" cy="31.2" r="1.5" />
      <circle cx="31.4" cy="31.2" r="1.5" />
    </Art>
  )
}

/** 사과 — a heart-shouldered apple with a dipped top, a stalk and one leaf. */
function Apple() {
  return (
    <Art slug="apple">
      <path
        d={
          'M 24 16.6 C 21.6 12.6 15.2 12.4 11.6 16.8 C 8 21.2 8.6 28.8 11.6 34.6' +
          ' C 13.8 38.8 16.8 41.4 19.6 41.2 C 21.4 41 22.6 40 24 40' +
          ' C 25.4 40 26.6 41 28.4 41.2 C 31.2 41.4 34.2 38.8 36.4 34.6' +
          ' C 39.4 28.8 40 21.2 36.4 16.8 C 32.8 12.4 26.4 12.6 24 16.6 Z'
        }
      />
      <path d="M 24 16.2 C 23.5 12.6 24.2 9.4 25.6 7.2" fill="none" />
      <path
        d={
          'M 25.8 10.8 C 29.2 7.4 34.2 7.6 35.8 9.8 C 34.2 12.8 28.9 14' +
          ' 25.8 10.8 Z'
        }
      />
      <path d="M 27 11 C 29.8 10.4 32.6 9.8 34.8 9.6" fill="none" />
    </Art>
  )
}

/**
 * 꽃 — six round petals, a seeded middle, a wobbly stem and two leaves.
 *
 * Petals are one scalloped outline rather than six overlapping circles: the
 * wash then reads as one bloom, and no petal is drawn twice over another.
 */
function Flower() {
  return (
    <Art slug="flower">
      <path
        d={
          'M 29.5 17 C 39.2 16.2 31 30.6 26.8 21.8 C 32.2 30 15.8 29.4 21.2 21.8' +
          ' C 16.6 30.4 8.8 16.2 18.5 17 C 8.8 17.8 17.2 3.4 21.2 12.2' +
          ' C 15.8 4 32.2 4.6 26.8 12.2 C 31.4 3.6 39.2 17.8 29.5 17 Z'
        }
      />
      <circle cx="24" cy="17" r="5" />
      <Dot cx={22.4} cy={16} r={0.8} />
      <Dot cx={25.4} cy={16.6} r={0.8} />
      <Dot cx={23.6} cy={18.8} r={0.8} />
      <path d="M 23.8 26.2 C 23.2 32 23.6 38 24.5 43.6" fill="none" />
      <path
        d={
          'M 23.4 34.6 C 19.6 31.4 14.6 32 13.2 34.6 C 14.6 38 20.2 38.6 23.4 34.6 Z'
        }
      />
      <path
        d={
          'M 24.2 39 C 27.6 36.4 32.2 37 33.4 39.2 C 32 42.2 27 42.6 24.2 39 Z'
        }
      />
    </Art>
  )
}

/**
 * 코끼리 — a standing elephant: a barrel body on two pillar legs, a head bigger
 * than the body is deep, a fanned ear and a thick wrinkled trunk.
 *
 * Ear and head are one closed outline with the ear's front edge drawn inside it
 * — the same trick the silhouette layer uses (`silhouetteArt/elephant.ts`): a
 * separate ear lobe would read as a lump behind the head. The trunk is what a
 * two-year-old sees first, so it is thick enough to survive being shrunk to a
 * 96px tile, and it bends forward at the tip — a straight one reads as a third
 * leg, which is exactly how the drafts of the silhouette kept failing.
 */
function Elephant() {
  return (
    <Art slug="elephant">
      <path
        d={
          'M 36 10.5 C 40 10.8 43.4 13.4 44.2 17.4 C 44.6 19.6 44.4 21.6 44 23.2' +
          ' C 44.6 26.6 44.8 30.4 44.4 34 C 44.2 36.6 43.4 38.8 42 40' +
          ' C 40.6 41.2 38.8 40.8 38.2 39.4 C 37.6 38 38 36.2 38.2 34.4' +
          ' C 38.4 31.6 38 29 37 27.2 C 35.6 28 34 28.4 32.4 28.4' +
          ' C 31 28.4 29.6 28.2 28.4 27.8 C 28.6 31 28.6 34.6 28.4 37.6' +
          ' C 28.3 39.6 27.8 41.4 26.6 42 C 25.2 42.6 23.4 42.2 22.8 41' +
          ' C 22.2 39.8 22.4 38 22.4 36 C 22.4 33.6 22.6 31.2 22.4 29.4' +
          ' C 20 29.6 17.2 29.6 14.8 29.4 C 14.8 31.6 14.9 34.4 14.8 37' +
          ' C 14.7 39 14.4 41 13.2 41.8 C 11.8 42.6 10 42.2 9.4 41' +
          ' C 8.8 39.8 9 38 9 36 C 9 33.6 9.2 31.2 8.8 29' +
          ' C 7.4 27.4 6.6 25 6.6 22.4 C 6.6 19.6 7.4 17 9 15.2' +
          ' C 10.8 13.4 13.6 12.6 16.4 12.4 C 20 12.2 24 12.2 27.4 12.6' +
          ' C 29 11.6 30.6 10.8 32.4 10.5 C 33.6 10.4 34.8 10.4 36 10.5 Z'
        }
      />
      <path d="M 32.6 12.6 C 35.6 14.6 35.8 18.6 33.4 21.4" fill="none" />
      <Dot cx={39.8} cy={17.4} />
      <path d="M 36.6 21.6 C 37.8 23.2 39.8 23.4 41 22.2" fill="none" />
      <path d="M 39.6 30.6 C 40.9 31.2 42.4 31.4 43.6 31" fill="none" />
    </Art>
  )
}

/**
 * 로켓 — a nose cone, a barrel body, two swept fins and one round window.
 *
 * No face: "얼굴은 동물의 경우에만" (오너 확정 · 결정 070), the same判 that took the
 * eyes off the car. What carries the subject instead is the structure — the cone,
 * the window and the fins — exactly as the wheels and windows carry the car.
 * No flame either (§2.5 S3 · R10): the rocket stands, it does not blast.
 */
function Rocket() {
  return (
    <Art slug="rocket">
      <path
        d={
          'M 24 4 C 28.2 6.2 31.2 12 32.6 19 C 33.6 24 34 27.2 34.2 30' +
          ' C 36.8 31.2 39.8 33.6 41.4 36.8 C 42.6 39.2 42.8 41.6 42.2 43.8' +
          ' C 39.2 43.2 35.8 41.8 33.2 40' +
          ' C 32 41.6 30 43.2 28 44 C 26.6 44.6 25.2 44.8 24 44.8' +
          ' C 22.8 44.8 21.4 44.6 20 44 C 18 43.2 16 41.6 14.8 40' +
          ' C 12.2 41.8 8.8 43.2 5.8 43.8 C 5.2 41.6 5.4 39.2 6.6 36.8' +
          ' C 8.2 33.6 11.2 31.2 13.8 30 C 14 27.2 14.4 24 15.4 19' +
          ' C 16.8 12 19.8 6.2 24 4 Z'
        }
      />
      <path d="M 16.6 15.8 C 19.8 17.2 28.2 17.2 31.4 15.8" fill="none" />
      <circle cx="24" cy="23" r="4.6" />
      <path
        d="M 21.4 34.2 C 20.8 37.2 20.6 40.4 20.6 43.2 M 26.6 34.2 C 27.2 37.2 27.4 40.4 27.4 43.2"
        fill="none"
      />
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
  elephant: Elephant,
  rocket: Rocket,
}

/**
 * Always `aria-hidden`: the card's accessible name is carried by the two names
 * printed under the drawing, so announcing the picture too would say it twice.
 */
export function ThemeArt({ slug }: { slug: ThemeSlug }) {
  const Drawing = ART[slug]

  return <Drawing />
}
