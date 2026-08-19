import type { ThemeSlug } from './themes'
import type { TracingArt } from './tracing'
import type { ColouringArt } from './colouring'
import { DINOSAUR_TRACING } from './tracingArt/dinosaur'
import { CAT_TRACING } from './tracingArt/cat'
import { DOG_TRACING } from './tracingArt/dog'
import { FISH_TRACING } from './tracingArt/fish'
import { CAR_TRACING } from './tracingArt/car'
import { BUTTERFLY_TRACING } from './tracingArt/butterfly'
import { APPLE_TRACING } from './tracingArt/apple'
import { FLOWER_TRACING } from './tracingArt/flower'
import { DINOSAUR_COLOURING } from './colouringArt/dinosaur'
import { CAT_COLOURING } from './colouringArt/cat'
import { DOG_COLOURING } from './colouringArt/dog'
import { FISH_COLOURING } from './colouringArt/fish'
import { CAR_COLOURING } from './colouringArt/car'
import { BUTTERFLY_COLOURING } from './colouringArt/butterfly'
import { APPLE_COLOURING } from './colouringArt/apple'
import { FLOWER_COLOURING } from './colouringArt/flower'

/**
 * 테마 → 도안 자산 (놀이 루프의 유일한 조회 경로).
 *
 * The flow asks by theme slug and gets the tracing layer (one per theme —
 * shared by its variations, 계약 7항) and the plain colouring layer. Both maps
 * are full `Record`s, so every theme on the board has its own drawing and the
 * lookup cannot miss: a ninth theme is a type error here before it is an empty
 * sheet of paper in front of a child.
 */
const TRACING: Record<ThemeSlug, TracingArt> = {
  dinosaur: DINOSAUR_TRACING,
  cat: CAT_TRACING,
  dog: DOG_TRACING,
  fish: FISH_TRACING,
  car: CAR_TRACING,
  butterfly: BUTTERFLY_TRACING,
  apple: APPLE_TRACING,
  flower: FLOWER_TRACING,
}

const COLOURING: Record<ThemeSlug, ColouringArt> = {
  dinosaur: DINOSAUR_COLOURING,
  cat: CAT_COLOURING,
  dog: DOG_COLOURING,
  fish: FISH_COLOURING,
  car: CAR_COLOURING,
  butterfly: BUTTERFLY_COLOURING,
  apple: APPLE_COLOURING,
  flower: FLOWER_COLOURING,
}

export function tracingArtFor(theme: ThemeSlug): TracingArt {
  return TRACING[theme]
}

export function colouringArtFor(theme: ThemeSlug): ColouringArt {
  return COLOURING[theme]
}
