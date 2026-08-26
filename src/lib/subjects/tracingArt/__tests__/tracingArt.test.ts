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
import { THEMES, type StageTwoThemeSlug } from '../../themes'
import type { TracingArt } from '../../tracing'

/**
 * 원년 여덟 테마의 따라 그리기 자산 — 하나도 빠짐없이, 같은 계약으로.
 *
 * 자산 라운드가 끝난 뒤로 "어느 테마를 골라도 자기 도안이 나온다"는 것은 화면의 약속이
 * 아니라 이 파일의 약속이다. 단계 2 자산을 가진 테마가 하나 늘면 `ART`가 타입 에러로
 * 먼저 걸린다.
 *
 * **자는 `StageTwoThemeSlug`다.** 단계 2가 휴면인 동안 새로 오는 테마는 단계 1 실루엣만
 * 갖고 오므로(코끼리, `artRegistry.ts`), 아홉 칸을 요구하는 자를 대면 "아직 안 그렸다"가
 * 회귀로 불린다 — 결정 055가 자리표시자에 크기 자를 대지 않은 것과 같은 판단이다.
 */

const ART: Record<StageTwoThemeSlug, TracingArt> = {
  dinosaur: DINOSAUR_TRACING,
  cat: CAT_TRACING,
  dog: DOG_TRACING,
  fish: FISH_TRACING,
  car: CAR_TRACING,
  butterfly: BUTTERFLY_TRACING,
  apple: APPLE_TRACING,
  flower: FLOWER_TRACING,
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

describe.each(STAGE_TWO)('%s tracing art', (slug) => {
  const art = ART[slug]

  it('belongs to its own theme', () => {
    expect(art.theme).toBe(slug)
  })

  it('is what the registry hands the play loop (계약 7항 — 테마당 하나)', () => {
    expect(tracingArtFor(slug)).toBe(art)
  })

  itKeepsTheTracingContract(art)
})
