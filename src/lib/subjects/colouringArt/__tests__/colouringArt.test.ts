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
import { THEMES, type StageTwoThemeSlug } from '@/lib/subjects/themes'
import type { ColouringArt } from '@/lib/subjects/colouring'

/**
 * 원년 여덟 테마의 색칠 자산 — 하나도 빠짐없이, 같은 계약으로.
 *
 * 단계 2 자산을 가진 테마가 하나 늘면 `ART`가 타입 에러로 먼저 걸린다: 칠할 수 없는
 * 종이가 아이 앞에 놓이는 경로를 자산 쪽에서 막는다. 단계 1만 갖고 온 테마(코끼리)는
 * 이 자의 대상이 아니다 — `tracingArt.test.ts`의 같은 주석을 보라.
 */

const ART: Record<StageTwoThemeSlug, ColouringArt> = {
  dinosaur: DINOSAUR_COLOURING,
  cat: CAT_COLOURING,
  dog: DOG_COLOURING,
  fish: FISH_COLOURING,
  car: CAR_COLOURING,
  butterfly: BUTTERFLY_COLOURING,
  apple: APPLE_COLOURING,
  flower: FLOWER_COLOURING,
}

const STAGE_TWO = Object.keys(ART) as readonly StageTwoThemeSlug[]

describe('the stage-two roster', () => {
  /* 단계 2가 휴면인 동안 온 테마들은 단계 1 자산만 갖고 왔다 (코끼리 · 로켓). */
  it('covers every theme but the stage-one newcomers — 빠뜨린 자산은 여기서 드러난다', () => {
    const STAGE_ONE_ONLY = new Set(['elephant', 'rocket'])

    expect(STAGE_TWO).toEqual(
      THEMES.map((theme) => theme.slug).filter((slug) => !STAGE_ONE_ONLY.has(slug)),
    )
  })
})

describe.each(STAGE_TWO)('%s colouring art', (slug) => {
  const art = ART[slug]

  it('belongs to its own theme', () => {
    expect(art.theme).toBe(slug)
  })

  it('is what the registry hands the play loop', () => {
    expect(colouringArtFor(slug)).toBe(art)
  })

  itKeepsTheColouringContract(art)
})
