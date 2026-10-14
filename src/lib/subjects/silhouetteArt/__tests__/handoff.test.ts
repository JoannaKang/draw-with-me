import { describe, expect, it } from 'vitest'

import { heroArtOf, isMinorRole } from '../sceneHero/handoff'

/**
 * 핸드오프 JSON → 실루엣 자산 — `minorOutlines`를 **역할 이름에서** 뽑는다.
 *
 * 작은 카드(S1b, 약 144×77 CSS px)에서 발가락·손가락 고리는 30단위 선(≈2.3px)이 고리
 * 지름(≈2.7px)을 메워 잉크 얼룩이 된다. 그 획들을 카드에서만 건너뛰도록 자산이 렌더 힌트를
 * 든다 — 좌표를 고치는 것이 아니라 "작으면 생략해도 되는 획"의 번호만 적는다.
 */

const closedLoop = 'M 0 0 C 10 0 10 10 0 10 C -10 10 -10 0 0 0 Z'
const openMark = 'M 0 0 C 10 5 20 5 30 0'

const data = (roles: readonly string[], outlines: readonly string[]) => ({
  silhouette: 'M 0 0 C 1 0 1 1 0 1 Z',
  outlines,
  outlineRoles: roles,
  fillsProposal: [],
})

describe('isMinorRole — 작은 렌더에서 생략할 획의 역할 규칙', () => {
  it('다리의 표식(발가락 고리)은 열려 있든 닫혀 있든 작은 획이다', () => {
    expect(isMinorRole('mark:leg-near-hind', closedLoop)).toBe(true)
    expect(isMinorRole('mark:leg-far-front', openMark)).toBe(true)
  })

  it('다리가 아닌 부위의 닫힌 고리(프테라의 손가락·발가락)도 작은 획이다', () => {
    expect(isMinorRole('mark:wing-upper', closedLoop)).toBe(true)
    expect(isMinorRole('mark:head-body', closedLoop)).toBe(true)
  })

  it('몸통 반점·입선·버팀선·부위 경계·외곽은 작은 획이 아니다 — 종 식별을 진다', () => {
    expect(isMinorRole('mark:torso', closedLoop)).toBe(false)
    /* 동물 데이터는 몸통 부위를 `body`라 부른다 — 같은 몸통이다. */
    expect(isMinorRole('mark:body', closedLoop)).toBe(false)
    expect(isMinorRole('mark:head-body', openMark)).toBe(false)
    expect(isMinorRole('mark:wing-upper', openMark)).toBe(false)
    expect(isMinorRole('part-edge:leg-near-hind', openMark)).toBe(false)
    expect(isMinorRole('boundary', closedLoop)).toBe(false)
  })
})

describe('heroArtOf — minorOutlines', () => {
  it('역할 규칙에 맞는 outlines의 번호를 든다', () => {
    const art = heroArtOf(
      'dinosaur',
      data(
        ['boundary', 'part-edge:torso', 'mark:leg-near-hind', 'mark:torso', 'mark:leg-far-hind'],
        [closedLoop, openMark, closedLoop, closedLoop, openMark],
      ),
    )
    expect(art.minorOutlines).toEqual([2, 4])
  })

  it('경계([0])는 역할이 무엇이든 넣지 않는다 — 형상이 사라지면 그림이 없다', () => {
    const art = heroArtOf(
      'dinosaur',
      data(['mark:leg-near-hind', 'mark:leg-near-hind'], [closedLoop, closedLoop]),
    )
    expect(art.minorOutlines).toEqual([1])
  })

  it('역할 정보가 없으면 힌트도 없다 — 전부 그린다', () => {
    const art = heroArtOf('dinosaur', {
      silhouette: 'M 0 0 C 1 0 1 1 0 1 Z',
      outlines: [closedLoop, closedLoop],
      fillsProposal: [],
    })
    expect(art.minorOutlines).toBeUndefined()
  })
})
