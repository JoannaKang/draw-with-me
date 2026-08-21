import type { SilhouetteArt } from '../silhouette'
import type { ThemeSlug } from '../themes'
import { DINOSAUR_SILHOUETTE } from './dinosaur'
import { CAT_SILHOUETTE } from './cat'
import { CAR_SILHOUETTE } from './car'
import {
  APPLE_SILHOUETTE,
  BUTTERFLY_SILHOUETTE,
  DOG_SILHOUETTE,
  FISH_SILHOUETTE,
  FLOWER_SILHOUETTE,
} from './placeholders'

/**
 * 테마 → 실루엣 자산 (scratch-loop §10.4 A5의 첫 배포 게이트).
 *
 * 여덟 전부 들어 있되 셋만 실작이다 — 공룡·고양이·자동차(결정 052). 나머지 다섯은
 * `placeholders.ts`의 임시 형상이고, 그 파일이 왜 그렇게 생겼는지도 거기 적혀 있다.
 * 게이트가 닫히는 것은 다섯이 실작으로 바뀌는 날이지, 이 `Record`가 채워진 오늘이
 * 아니다.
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
}
