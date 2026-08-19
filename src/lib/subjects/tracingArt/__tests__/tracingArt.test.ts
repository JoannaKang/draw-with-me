import { describe, expect, it } from 'vitest'

import { itKeepsTheTracingContract } from './contract'
import { APPLE_TRACING } from '../apple'
import { BUTTERFLY_TRACING } from '../butterfly'
import { CAR_TRACING } from '../car'
import { CAT_TRACING } from '../cat'
import { DINOSAUR_TRACING } from '../dinosaur'
import { DOG_TRACING } from '../dog'
import { FISH_TRACING } from '../fish'
import { FLOWER_TRACING } from '../flower'
import { tracingArtFor } from '../../artRegistry'
import { THEMES, type ThemeSlug } from '../../themes'
import type { TracingArt } from '../../tracing'

/**
 * 여덟 테마의 따라 그리기 자산 — 하나도 빠짐없이, 같은 계약으로.
 *
 * 자산 라운드가 끝난 뒤로 "어느 테마를 골라도 자기 도안이 나온다"는 것은 화면의 약속이
 * 아니라 이 파일의 약속이다. 테마가 아홉 번째로 늘어나면 `ART`가 타입 에러로 먼저 걸린다.
 */

const ART: Record<ThemeSlug, TracingArt> = {
  dinosaur: DINOSAUR_TRACING,
  cat: CAT_TRACING,
  dog: DOG_TRACING,
  fish: FISH_TRACING,
  car: CAR_TRACING,
  butterfly: BUTTERFLY_TRACING,
  apple: APPLE_TRACING,
  flower: FLOWER_TRACING,
}

describe.each(THEMES.map((theme) => theme.slug))('%s tracing art', (slug) => {
  const art = ART[slug]

  it('belongs to its own theme', () => {
    expect(art.theme).toBe(slug)
  })

  it('is what the registry hands the play loop (계약 7항 — 테마당 하나)', () => {
    expect(tracingArtFor(slug)).toBe(art)
  })

  itKeepsTheTracingContract(art)
})
