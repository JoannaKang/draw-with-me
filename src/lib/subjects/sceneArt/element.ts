import type { SceneElement, SceneLayerName, SceneStroke } from './scene'
import { SCENE_WIDTHS } from './widths'

/**
 * 장면 파일이 구성만 적게 해 주는 손 — 굵기는 레이어가 정한다 (§6.3 N16 · §6.4 D4).
 *
 * 여섯 장면이 굵기를 저마다 적으면 언젠가 한 장면만 굵어지고, 그 장면에서 깊이가 뒤집힌다.
 * 굵기를 여기 한 곳에서 붙이면 장면 파일에 남는 것은 **무엇이 어디에 서는가**뿐이다.
 */
const WIDTH_OF: Record<SceneLayerName, number> = {
  /** 지평선 한 줄 — 중경과 같은 굵기다. 땅과 하늘을 가르는 선은 물러나면 안 된다. */
  ground: SCENE_WIDTHS.horizon,
  far: SCENE_WIDTHS.far,
  mid: SCENE_WIDTHS.nearMid,
  near: SCENE_WIDTHS.nearMid,
}

/**
 * 배경 요소 하나.
 *
 * `name`은 화면에 나오지 않는 식별자다 (§5.4 — 배경의 이름은 보호자가 입으로 부른다).
 * 반복 무리는 이름 끝에 `×3`처럼 낱개 수를 적는다 — N6은 무리 하나를 하나로 세고,
 * N7은 그 수가 셋을 넘지 않는지를 본다.
 */
export function element(
  name: string,
  layer: SceneLayerName,
  strokes: readonly string[],
): SceneElement {
  return {
    name,
    layer,
    strokes: strokes.map((d) => ({ d, width: WIDTH_OF[layer] })),
  }
}

/** 장면 전용 주인공 추가 획 — 굵기는 언제나 정체성 획의 것이다 (`heroDetail`). */
export function heroStrokes(strokes: readonly string[]): readonly SceneStroke[] {
  return strokes.map((d) => ({ d, width: SCENE_WIDTHS.heroDetail }))
}
