import { describe, expect, it } from 'vitest'

import { itKeepsTheSilhouetteContract } from './contract'
import { boundingBox, closedPolygon } from './geometry'
import { SCENE_HEROES } from './sceneHeroes'
import { CATEGORIES } from '@/lib/subjects/categories'
import { categoryBlock } from '@/lib/subjects/playlist'
import { hasScene } from '@/lib/subjects/sceneArt'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'
import { samplePath } from '@/lib/tracing/centreline'

/**
 * 장면 주인공 자산의 계약 — 결정 076 · `Docs/design/scene-hero-art.md` (v3.1).
 *
 * 그 문서 §5가 사람과 기계의 몫을 갈라 놓았다: A1~A3(종 이름 · 나란히 · 부분 공개),
 * A4(식별자 명세가 그림에 있는가), H(안전)는 사람이 `/dev/art/scene`·`/dev/art/silhouette`
 * 에서 보고, 여기서는 **화면이 없으면 조용히 깨지는 치수**만 붙든다. 의미 랜드마크가 필요한
 * 비율(머리 길이 ÷ 전체 길이 등)은 제작 스크립트의 검증으로 남기고, 여기서 재는 것은 외곽
 * 박스뿐이다.
 *
 * 장면에 놓인 뒤의 치수(F4 · N3 · N5 · I1)는 `sceneArt.test.ts`가 잰다 — 배치는 장면의 것이다.
 */

/** B4 외곽 박스 가로÷세로의 허용 오차. */
const ASPECT_SLACK = 0.12

/** 채운 경로는 자산당 여섯까지 — 눈·콧구멍이 거의 전부다(G1·G4). */
const MAX_FILLS = 6

/** 생략 힌트에 드는 획의 최대 크기(자산 단위) — 발가락·손가락 고리는 지름 50 안쪽이다. */
const MINOR_SIZE = 60

/** 하위 경로로 가른다 — 각 조각은 `M`으로 시작한다. */
const subpaths = (d: string) =>
  d
    .trim()
    .split(/(?=M)/)
    .map((one) => one.trim())
    .filter((one) => one.length > 0)

const commandsOf = (d: string) => new Set(d.match(/[A-Za-z]/g) ?? [])

describe('장면 주인공 명단 — 결정 076으로 다시 그린 자산', () => {
  /**
   * **장면이 있는 자산만 이 규칙을 따른다.** 규칙이 R6(붓 폭)·R7(닫힌 칸 금지)을 걷어낸
   * 것은 색이 선 아래를 균일하게 지나가는 장면 스크래치에서만 맞는 말이고, 실루엣 채움
   * 종이에서는 그 둘이 여전히 아이의 붓이 닿는 자리를 지킨다.
   */
  it.each(SCENE_HEROES.map((hero) => [hero.name, hero] as const))(
    '%s — 장면이 있다',
    (_name, hero) => {
      expect(hasScene(hero.theme, hero.variationKey)).toBe(true)
      expect(silhouetteArtOf(hero.theme, hero.variationKey)).toBe(hero.art)
    },
  )

  /**
   * **076 주인공의 채움 종이는 존재하지 않는다** (Q1 — 그 자리에서 교체한 근거).
   *
   * 공룡 블록은 대표(브라키오)와 종 셋, 동물 블록은 고양이·강아지·코끼리, 바다 블록은
   * 물고기뿐이고 전부 장면 종이다. 소품 변주는 자기 실루엣이 없어 자산 게이트
   * (`hasOwnSilhouette`)가 목록에 올리지 않는다. 그래서 076 아트가 실루엣 채움(R6 · 붓 폭
   * 200)을 지날 길이 없다 — 이 테스트가 깨지는 날이 그 길이 생기는 날이다.
   */
  it.each(['dinosaur', 'animal', 'sea'] as const)(
    '%s 블록의 모든 종이는 장면 종이다 — 회전 어느 쪽에서도',
    (slug) => {
      const category = CATEGORIES.find((one) => one.slug === slug)!

      for (let rotation = 0; rotation < category.pool.length + 1; rotation += 1) {
        const block = categoryBlock(category, rotation)
        expect(block.papers.length).toBeGreaterThan(0)
        for (const paper of block.papers) {
          expect(hasScene(paper.theme, paper.variationKey)).toBe(true)
        }
      }
    },
  )

  /** 명단의 테마 실루엣은 그 블록 안에서만 쓰인다 — 076 주인공이 칠하는 종이로 새지 않는다. */
  it('076 주인공은 전부 장면 종이 블록 안에 있다', () => {
    const scratchOnly = new Set(['dinosaur', 'animal', 'sea'])
    for (const hero of SCENE_HEROES) {
      const category = CATEGORIES.find((one) =>
        [one.lead, ...one.pool].some(
          (design) =>
            design !== null &&
            design.theme === hero.theme &&
            design.variationKey === hero.variationKey,
        ),
      )
      expect(scratchOnly.has(category?.slug ?? '')).toBe(true)
    }
  })
})

describe.each(SCENE_HEROES.map((hero) => [hero.name, hero] as const))(
  '%s 주인공 선화 (결정 076)',
  (_name, hero) => {
    const { art } = hero
    const polygon = closedPolygon(art.silhouette)

    /* 닫힘 · 무대 위 · 경계에서 시작 · 점 계약 — 실루엣 자산 공통 계약은 그대로 지난다. */
    itKeepsTheSilhouetteContract(art, hero.theme)

    /**
     * **B4 외곽 박스 가로÷세로.** v2의 어색함은 이 한 수에서 가장 먼저 드러났다(브라키오
     * 1.70 → 1.36 — "도마뱀"). 판정 실루엣(합집합, D4)의 박스로 잰다.
     */
    it(`외곽 박스 가로÷세로가 ${hero.aspect} ± ${ASPECT_SLACK} (B4)`, () => {
      const box = boundingBox(polygon)
      expect(Math.abs(box.width / box.height - hero.aspect)).toBeLessThanOrEqual(ASPECT_SLACK)
    })

    /**
     * **판정 실루엣은 닫힌 하나, `M`·`C`로만** (D4 · N2). 부위 합집합이라도 판정 C와 S5가
     * 걷는 것은 폴리곤 하나다 — 서브패스가 둘이면 오려냄이 두 덩어리가 된다.
     */
    it('판정 실루엣은 M·C로만 그린 닫힌 단일 경로다 (D4)', () => {
      const commands = commandsOf(art.silhouette)
      expect([...commands].sort()).toEqual(['C', 'M', 'Z'])
      expect(subpaths(art.silhouette)).toHaveLength(1)
      expect(art.silhouette.trim().endsWith('Z')).toBe(true)
    })

    /** 공개도 장면도 경계를 `outlines[0]`에서 찾는다 — 판정 실루엣과 같은 궤적이다. */
    it('outlines[0]은 판정 실루엣과 같은 궤적이다', () => {
      expect(art.outlines[0]).toBe(art.silhouette)
    })

    it('선화는 M·C·Z로만 그린다 — 장면 렌더와 래스터 자가 같은 답을 낸다', () => {
      for (const outline of art.outlines) {
        for (const command of commandsOf(outline)) expect(['M', 'C', 'Z']).toContain(command)
      }
    })

    /**
     * **눈은 점이 아니라 채운 경로다** (G1). 채운 세로 타원 + 왼쪽 위 반사광 구멍 —
     * 원 하나(`dots`)로는 반사광을 그릴 수 없다.
     */
    it('눈을 채운 경로로 든다 — 점(dots)을 쓰지 않는다 (G1)', () => {
      expect(art.fills?.length ?? 0).toBeGreaterThan(0)
      expect(art.dots ?? []).toHaveLength(0)
    })

    /**
     * **발가락·손가락 고리는 작은 렌더에서 생략할 수 있는 획이다** (`minorOutlines`).
     *
     * S1b 카드(약 144×77 CSS px)에서 30단위 선(≈2.3px)이 고리 지름(≈2.7px)을 메워 얼룩이
     * 된다(ui 시각 검증). 다리 표식(발가락 고리) 역할은 빠짐없이 들어가고, 든 것은 전부
     * 작은 고리이며, 종을 지는 몸통 반점은 들지 않는다.
     */
    it('발가락·손가락 고리·발톱을 작은 렌더 생략 힌트로 든다 (minorOutlines)', () => {
      const minor = art.minorOutlines ?? []
      if (hero.hasMinorMarks) {
        /* 발가락 고리 3/2 · 손가락 3 · 발톱 2씩 — 어느 자산이든 다섯은 넘는다. */
        expect(minor.length).toBeGreaterThanOrEqual(5)
      } else {
        /* 표식이 전부 열린 획(수염·줄무늬·띠)인 자산은 카드에서 하나도 빠지지 않는다. */
        expect(minor).toHaveLength(0)
      }

      hero.roles.forEach((role, index) => {
        if (role.startsWith('mark:leg-')) expect(minor).toContain(index)
      })

      for (const index of minor) {
        expect(hero.roles[index]).not.toBe('mark:torso')
        expect(hero.roles[index]).not.toBe('mark:body')
        expect(hero.roles[index].startsWith('mark:')).toBe(true)

        const box = boundingBox(samplePath(art.outlines[index].replace(/Z/g, '')))
        expect(Math.max(box.width, box.height)).toBeLessThanOrEqual(MINOR_SIZE)
      }
    })

    /**
     * **채움은 닫힌 경로만, 자산당 여섯까지.** 열린 경로를 채우면 브라우저가 몰래 닫아
     * 그리므로 모양이 자산과 달라진다. 서브패스마다 `Z`로 닫히는지 본다 — 반사광 구멍도
     * 닫힌 둘째 서브패스다.
     */
    it(`채운 경로는 전부 닫혀 있고 ${MAX_FILLS}개까지다`, () => {
      const fills = art.fills ?? []
      expect(fills.length).toBeLessThanOrEqual(MAX_FILLS)

      for (const fill of fills) {
        for (const command of commandsOf(fill)) expect(['M', 'C', 'Z']).toContain(command)
        for (const piece of subpaths(fill)) expect(piece.endsWith('Z')).toBe(true)
      }
    })
  },
)
