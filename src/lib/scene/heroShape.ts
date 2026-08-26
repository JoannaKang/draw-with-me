import { silhouetteArtOf } from '../subjects/silhouette'
import type { SceneArt } from '../subjects/sceneArt'

/**
 * 주인공 형상 — 장면이 놓은 자리의 닫힌 형상 하나 (scene-reveal §5.1 · §6.6).
 *
 * 두 곳이 이 형상을 본다. **판정 C**는 "주인공 안 셀 중 열린 비율"을 재고(§5.1),
 * **주인공 마무리**는 그 안쪽 잔여 덮개만 연다(§5.2). S5에서 아이의 색을 오려 한 덩어리로
 * 세우는 것도 같은 형상이다(§8).
 *
 * **자산을 고치지 않는다** (§6.6 재사용 규칙). `silhouetteArt/`의 실루엣은 단계 2에서
 * 무대를 가득 채우고 장면에서는 제자리에 서는데, 그림이 두 벌 생기면 한쪽만 고쳐진 날
 * 오려냄과 선화가 어긋난다. 달라지는 것은 좌표뿐이므로 변환 하나로 끝난다 — 화면의
 * `transform`과 **같은 수**를 쓰므로(`hero.scale`·`tx`·`ty`) 판정이 보는 자리와 아이가
 * 보는 자리가 갈라질 수 없다.
 */

/** 읽을 수 있는 명령 — 자산 계약이 쓰는 것 전부다 (절대 좌표 `M`·`L`·`C`와 닫음). */
const COMMANDS = new Set(['M', 'L', 'C', 'Z'])

/** 소수 세 자리 — 무대 단위의 1/1000이라 눈에도 판정에도 걸리지 않는다. */
const round = (value: number) => Number(value.toFixed(3))

/**
 * path 하나를 옮기고 늘린다 — `translate(tx ty) scale(s)`와 같은 답.
 *
 * 자산의 path는 절대 명령과 좌표쌍만으로 이루어져 있어(§6.1 L4 · `silhouette.ts`),
 * 숫자는 예외 없이 x·y가 번갈아 온다. 그래서 명령을 해석할 필요 없이 쌍마다 같은 변환을
 * 먹이면 된다.
 *
 * **읽지 못하는 path는 그대로 돌려준다.** 던지면 그 종이가 아이 앞에서 사라지고, 변환되지
 * 않은 형상은 판정이 헐거워질 뿐이라 오차가 아이 쪽으로 기운다 (CLAUDE.md 규칙 4).
 */
export function transformPath(d: string, scale: number, tx: number, ty: number): string {
  if (typeof d !== 'string' || d.length === 0) return d

  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g)
  if (tokens === null) return d
  if (tokens.some((token) => /[A-Za-z]/.test(token) && !COMMANDS.has(token))) return d

  const out: string[] = []
  let axis: 'x' | 'y' = 'x'

  for (const token of tokens) {
    if (/[A-Za-z]/.test(token)) {
      out.push(token)
      axis = 'x'
      continue
    }

    const value = Number(token)
    if (!Number.isFinite(value)) return d

    out.push(String(round(value * scale + (axis === 'x' ? tx : ty))))
    axis = axis === 'x' ? 'y' : 'x'
  }

  return out.join(' ')
}

/** 이 장면에서 주인공이 서 있는 자리의 닫힌 형상. */
export function heroShapeOf(scene: SceneArt): string {
  const art = silhouetteArtOf(scene.theme, scene.variationKey)
  const { scale, tx, ty } = scene.hero

  return transformPath(art.silhouette, scale, tx, ty)
}
