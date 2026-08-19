import type { ThemeSlug } from './themes'
import type { TracingArt } from './tracing'
import type { ColouringArt } from './colouring'
import { DINOSAUR_TRACING } from './tracingArt/dinosaur'
import { DINOSAUR_COLOURING } from './colouringArt/dinosaur'

/**
 * 테마 → 도안 자산 (놀이 루프의 유일한 조회 경로).
 *
 * The flow asks by theme slug and gets the tracing layer (one per theme —
 * shared by its variations, 계약 7항) and the plain colouring layer. Until the
 * asset round fills all eight themes, a missing entry falls back to the
 * dinosaur rather than to an error screen — no-fail (CLAUDE.md rule 4). The
 * fallback becomes unreachable once both maps are full `Record`s; the asset
 * round should tighten the types then and delete this sentence.
 */
const TRACING: Partial<Record<ThemeSlug, TracingArt>> = {
  dinosaur: DINOSAUR_TRACING,
}

const COLOURING: Partial<Record<ThemeSlug, ColouringArt>> = {
  dinosaur: DINOSAUR_COLOURING,
}

export function tracingArtFor(theme: ThemeSlug): TracingArt {
  return TRACING[theme] ?? DINOSAUR_TRACING
}

export function colouringArtFor(theme: ThemeSlug): ColouringArt {
  return COLOURING[theme] ?? DINOSAUR_COLOURING
}
