import type { SilhouetteArt } from '../silhouette'
import type { ThemeSlug } from '../themes'
import { DINOSAUR_SILHOUETTE } from './dinosaur'
import { CAT_SILHOUETTE } from './cat'
import { CAR_SILHOUETTE } from './car'
import { STEGOSAURUS_SILHOUETTE } from './stegosaurus'
import { PTERANODON_SILHOUETTE } from './pteranodon'
import { TRICERATOPS_SILHOUETTE } from './triceratops'
import { DOG_SILHOUETTE } from './dog'
import { FISH_SILHOUETTE } from './fish'
import { BUTTERFLY_SILHOUETTE } from './butterfly'
import { APPLE_SILHOUETTE } from './apple'
import { FLOWER_SILHOUETTE } from './flower'
import { ELEPHANT_SILHOUETTE } from './elephant'
import { ROCKET_SILHOUETTE } from './rocket'

/**
 * 테마 → 실루엣 자산 (scratch-loop §10.4 A5의 첫 배포 게이트).
 *
 * **전부 실작이다.** 공룡·고양이·자동차가 먼저 왔고(결정 052·055), 남은 다섯
 * (강아지·물고기·나비·사과·꽃)이 결정 063이 예고한 아트 라운드에서 볼록 껍질 자리표시자를
 * 대신했다. 자리표시자 파일은 남는 참조가 없어 삭제했다 — 이제 임시인 도안은 없다.
 * 코끼리는 원년 여덟 뒤에 처음으로 **단계 1 자산만 갖고 온 테마**였고, 로켓이 그 뒤를
 * 잇는다 — 우주 칸을 여는 열 번째 도안이다 (장면 스크래치 1단계).
 */
export const SILHOUETTES: Record<ThemeSlug, SilhouetteArt> = {
  dinosaur: DINOSAUR_SILHOUETTE,
  cat: CAT_SILHOUETTE,
  dog: DOG_SILHOUETTE,
  fish: FISH_SILHOUETTE,
  car: CAR_SILHOUETTE,
  butterfly: BUTTERFLY_SILHOUETTE,
  apple: APPLE_SILHOUETTE,
  flower: FLOWER_SILHOUETTE,
  elephant: ELEPHANT_SILHOUETTE,
  rocket: ROCKET_SILHOUETTE,
}

/** 공룡 카테고리 안의 종 도안 (scratch-loop §8.6 · 결정 059). */
export type DinosaurSpecies = 'stegosaurus' | 'pteranodon' | 'triceratops'

/**
 * 공룡 블록의 종 도안 셋 — 대표 공룡(`SILHOUETTES.dinosaur`) 옆에 서는 세 장.
 *
 * **`SILHOUETTES`(테마 Record)에 넣지 않는다.** 종은 테마가 아니다 — 스테고와
 * 트리케라는 같은 공룡 테마 안의 **다른 도안**이고, 그 구분을 담을 자리는 카테고리
 * 체계의 (카테고리, 도안) 쌍이지 여덟 칸짜리 테마 표가 아니다(§7.3 · §8.5). 재생
 * 목록·S1b 도안 판·이름표가 이 셋을 집어 가는 배선은 다음 라운드 몫이고(§19 단계
 * 1~2), 그때까지 여기는 **아트 자산의 보관처**이자 검수 페이지의 입력이다.
 *
 * 그래서 자산 게이트(§7.3)도 아직 열리지 않았다: 이 Record에 있다는 것이 곧 목록에
 * 오른다는 뜻이 아니고, 아이 화면에서는 아무 데서도 이 셋에 닿지 않는다.
 */
export const DINOSAUR_SPECIES: Record<DinosaurSpecies, SilhouetteArt> = {
  stegosaurus: STEGOSAURUS_SILHOUETTE,
  pteranodon: PTERANODON_SILHOUETTE,
  triceratops: TRICERATOPS_SILHOUETTE,
}
