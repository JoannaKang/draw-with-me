import { describe, expect, it } from 'vitest'

import { itKeepsTheColouringContract } from './contract'
import { APPLE_COLOURING } from '../apple'
import { BUTTERFLY_COLOURING } from '../butterfly'
import { CAR_COLOURING } from '../car'
import { CAT_COLOURING } from '../cat'
import { DINOSAUR_COLOURING } from '../dinosaur'
import { DOG_COLOURING } from '../dog'
import { FISH_COLOURING } from '../fish'
import { FLOWER_COLOURING } from '../flower'
import { colouringArtFor } from '@/lib/subjects/artRegistry'
import { THEMES, type ThemeSlug } from '@/lib/subjects/themes'
import type { ColouringArt } from '@/lib/subjects/colouring'

/**
 * 여덟 테마의 색칠 자산 — 하나도 빠짐없이, 같은 계약으로.
 *
 * 테마가 아홉 번째로 늘어나면 `ART`가 타입 에러로 먼저 걸린다: 칠할 수 없는 종이가
 * 아이 앞에 놓이는 경로를 자산 쪽에서 막는다.
 */

const ART: Record<ThemeSlug, ColouringArt> = {
  dinosaur: DINOSAUR_COLOURING,
  cat: CAT_COLOURING,
  dog: DOG_COLOURING,
  fish: FISH_COLOURING,
  car: CAR_COLOURING,
  butterfly: BUTTERFLY_COLOURING,
  apple: APPLE_COLOURING,
  flower: FLOWER_COLOURING,
}

describe.each(THEMES.map((theme) => theme.slug))('%s colouring art', (slug) => {
  const art = ART[slug]

  it('belongs to its own theme', () => {
    expect(art.theme).toBe(slug)
  })

  it('is what the registry hands the play loop', () => {
    expect(colouringArtFor(slug)).toBe(art)
  })

  itKeepsTheColouringContract(art)
})
