import type { StageTwoThemeSlug, ThemeSlug } from './themes'
import type { TracingArt } from './tracing'
import type { ColouringArt } from './colouring'
import { DINOSAUR_TRACING } from './tracingArt/dinosaur'
import { CAT_TRACING } from './tracingArt/cat'
import { DOG_TRACING } from './tracingArt/dog'
import { FISH_TRACING } from './tracingArt/fish'
import { CAR_TRACING } from './tracingArt/car'
import { BUTTERFLY_TRACING } from './tracingArt/butterfly'
import { APPLE_TRACING } from './tracingArt/apple'
import { FLOWER_TRACING } from './tracingArt/flower'
import { DINOSAUR_COLOURING } from './colouringArt/dinosaur'
import { CAT_COLOURING } from './colouringArt/cat'
import { DOG_COLOURING } from './colouringArt/dog'
import { FISH_COLOURING } from './colouringArt/fish'
import { CAR_COLOURING } from './colouringArt/car'
import { BUTTERFLY_COLOURING } from './colouringArt/butterfly'
import { APPLE_COLOURING } from './colouringArt/apple'
import { FLOWER_COLOURING } from './colouringArt/flower'

/**
 * 테마 → 단계 2 도안 자산 (따라 그리기·색칠의 유일한 조회 경로).
 *
 * The flow asks by theme slug and gets the tracing layer (one per theme —
 * shared by its variations, 계약 7항) and the plain colouring layer. Both maps
 * are full `Record`s over **`StageTwoThemeSlug`**, so every theme that has a
 * stage-two drawing has its own and the lookup cannot miss.
 *
 * **원년 여덟만 여기 있다.** 단계 2는 휴면이라(§10.4 A3) 그 뒤에 온 테마들(코끼리·로켓)은
 * 단계 1 자산만 갖고 왔고, 그 사실이 표의 모양에 남아 있다 — 여덟 칸짜리 표에 억지로
 * 아홉째 줄을 채워 넣으면 "그리지 않았다"가 코드에서 사라진다.
 *
 * **후보 F(단계 전환 UI)가 각성 때 단계 2 자산 유무로 게이트해야 한다** — 단계 2를
 * 다시 켜는 라운드는 여기 있는 여덟만 그 화면에 올리든가, 없는 테마의 자산을 마저
 * 그리든가 둘 중 하나를 명시적으로 골라야 한다.
 */
const TRACING: Record<StageTwoThemeSlug, TracingArt> = {
  dinosaur: DINOSAUR_TRACING,
  cat: CAT_TRACING,
  dog: DOG_TRACING,
  fish: FISH_TRACING,
  car: CAR_TRACING,
  butterfly: BUTTERFLY_TRACING,
  apple: APPLE_TRACING,
  flower: FLOWER_TRACING,
}

const COLOURING: Record<StageTwoThemeSlug, ColouringArt> = {
  dinosaur: DINOSAUR_COLOURING,
  cat: CAT_COLOURING,
  dog: DOG_COLOURING,
  fish: FISH_COLOURING,
  car: CAR_COLOURING,
  butterfly: BUTTERFLY_COLOURING,
  apple: APPLE_COLOURING,
  flower: FLOWER_COLOURING,
}

/**
 * 단계 2 자산이 없는 테마에는 **던지지 않고 대신할 도안을 준다**.
 *
 * 단계 2가 휴면인 동안 이 경로에 닿을 길은 없다 — 놀이 루프도 검수대도 원년 여덟만
 * 지난다. 그래도 없는 칸을 예외로 만들지 않는 것은 실루엣 쪽의 "모르는 도안에는 테마
 * 실루엣" 폴백과 같은 정신이다 (CLAUDE.md 규칙 4): 자산 하나가 비었다는 이유로 아이
 * 앞의 종이가 빈 종이가 되는 경로를 남기지 않는다.
 */
const STAGE_TWO_STAND_IN: Partial<Record<ThemeSlug, StageTwoThemeSlug>> = {
  /* 코끼리는 동물이므로 고양이가, 로켓은 탈것이므로 자동차가 대신 선다 — 폴백의 기준은
     카테고리가 아니라 **단계 2 자산이 있는 가장 가까운 소재**다. */
  elephant: 'cat',
  rocket: 'car',
}

const stageTwo = (theme: ThemeSlug): StageTwoThemeSlug =>
  STAGE_TWO_STAND_IN[theme] ?? (theme as StageTwoThemeSlug)

export function tracingArtFor(theme: ThemeSlug): TracingArt {
  return TRACING[stageTwo(theme)]
}

export function colouringArtFor(theme: ThemeSlug): ColouringArt {
  return COLOURING[stageTwo(theme)]
}
