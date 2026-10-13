import { DINOSAUR_SPECIES, SILHOUETTES } from '..'
import BRACHIOSAURUS from '../sceneHero/brachiosaurus.json'
import PTERANODON from '../sceneHero/pteranodon.json'
import STEGOSAURUS from '../sceneHero/stegosaurus.json'
import TRICERATOPS from '../sceneHero/triceratops.json'
import type { SilhouetteArt } from '@/lib/subjects/silhouette'
import type { ThemeSlug } from '@/lib/subjects/themes'

/**
 * 계약 테스트의 갈림길 — **어느 자산이 장면 주인공 규칙(결정 076)을 따르는가.**
 *
 * `Docs/design/scene-hero-art.md`는 "단계 1 주인공에 한해" 옛 실루엣 세부 조항(R5·R6 ·
 * 결정 058 디테일 5조 · 066·067 상한 · 카와이 몸틀)을 대체한다. 그런데 장면이 있다는 것만으로
 * 그 규칙을 따르게 되지는 않는다 — 고양이·자동차·꽃·물고기·로켓은 장면 주인공이지만 아직
 * 옛 그림체 그대로이고(076 로드맵: 공룡 → 동물 → 사물), 그 자산들은 옛 조항이 계속 붙든다.
 *
 * 그래서 이 표는 **076으로 다시 그린 자산의 명단**이다. 들어오는 조건은 둘이고 둘 다
 * 테스트가 붙든다(`sceneHeroArt.test.ts`): 장면이 있어야 하고(장면이 없는 자산은 이 규칙을
 * 따를 수 없다 — 실루엣 채움 종이의 규칙은 그대로다), 이 규칙의 치수를 지켜야 한다.
 * 동물·사물 라운드에서 자산이 다시 그려지면 그 줄이 여기로 옮겨 오고, 옛 조항의 표에서는
 * 저절로 빠진다(`isOldRuleTheme`).
 *
 * `aspect`는 B4 실측표의 외곽 박스 가로÷세로다(프테라노돈은 v2 실측 — 앞 날개를 접어 1.49).
 */
export type SceneHero = {
  readonly theme: ThemeSlug
  readonly variationKey: string
  readonly name: string
  readonly art: SilhouetteArt
  readonly aspect: number
  /** 데이터 파일의 획 역할 — `outlines`와 같은 순서 (제작 기록 · 계약 테스트의 대조용). */
  readonly roles: readonly string[]
}

export const SCENE_HEROES: readonly SceneHero[] = [
  {
    theme: 'dinosaur',
    variationKey: 'plain',
    name: '브라키오사우루스',
    art: SILHOUETTES.dinosaur,
    aspect: 1.36,
    roles: BRACHIOSAURUS.outlineRoles,
  },
  {
    theme: 'dinosaur',
    variationKey: 'stegosaurus',
    name: '스테고사우루스',
    art: DINOSAUR_SPECIES.stegosaurus,
    aspect: 1.8,
    roles: STEGOSAURUS.outlineRoles,
  },
  {
    theme: 'dinosaur',
    variationKey: 'pteranodon',
    name: '프테라노돈',
    art: DINOSAUR_SPECIES.pteranodon,
    aspect: 1.49,
    roles: PTERANODON.outlineRoles,
  },
  {
    theme: 'dinosaur',
    variationKey: 'triceratops',
    name: '트리케라톱스',
    art: DINOSAUR_SPECIES.triceratops,
    aspect: 1.8,
    roles: TRICERATOPS.outlineRoles,
  },
]

/** 이 자산이 장면 주인공 규칙을 따르는가 — 옛 조항의 범위를 좁히는 자. */
export const isSceneHeroArt = (art: SilhouetteArt): boolean =>
  SCENE_HEROES.some((hero) => hero.art === art)

/** 옛 실루엣 세부 조항이 계속 붙드는 테마 — 테마 실루엣이 076 주인공이 아닌 것. */
export const isOldRuleTheme = (theme: ThemeSlug): boolean => !isSceneHeroArt(SILHOUETTES[theme])
