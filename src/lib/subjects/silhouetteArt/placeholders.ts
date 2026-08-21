import { samplePath, type StagePoint } from '@/lib/tracing/centreline'

import { colouringArtFor } from '../artRegistry'
import type { SilhouetteArt } from '../silhouette'
import type { ThemeSlug } from '../themes'

/**
 * **임시 자산.** 강아지·물고기·나비·사과·꽃 다섯 테마의 자리표시자다 —
 * 첫 배포 자산이 아니다 (scratch-loop §10.2 이행 경로, §10.4 A5).
 *
 * 실작 3종(공룡·고양이·자동차)이 결정 052에서 먼저 확정됐고, 나머지 다섯은 다음 아트
 * 라운드를 기다린다. 그동안 레지스트리가 여덟 테마 완전한 `Record`여야 하는 이유는
 * 하나다: 조회가 빗나가면 아이 앞에 빈 종이가 놓이고, 빈 종이는 §2.6의 무반응이다.
 *
 * 만드는 법은 문서가 지목한 그대로다 — **현행 `colouringArt` 영역들의 합집합을 감싸는
 * 볼록 껍질**. 좌표계가 이미 같고(결정 043·050) 몸통 전체를 덮도록 만들어져 있어
 * 실루엣의 1차 근사가 된다. 모서리를 둥글리지 않고 각진 채로 두는 것은 의도다:
 * 화면에서 보는 사람이 "아직 안 그려진 것"임을 한눈에 알아야 하고, R1(알아보임)을
 * 통과할 리 없는 형상이 매끈하게 다듬어져 있으면 다 된 것처럼 보인다.
 *
 * **여기 있는 다섯에는 정체성 부위 획이 없다** (R3 미충족). 윤곽은 경계 한 획뿐이다.
 */

/** 볼록 껍질 (Andrew monotone chain). 껍질은 원래 영역들을 반드시 전부 감싼다. */
function convexHull(points: readonly StagePoint[]): readonly StagePoint[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  if (sorted.length < 3) return sorted

  const turn = (o: StagePoint, a: StagePoint, b: StagePoint) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)

  const chain = (source: readonly StagePoint[]): StagePoint[] => {
    const built: StagePoint[] = []
    for (const point of source) {
      while (built.length >= 2 && turn(built[built.length - 2], built[built.length - 1], point) <= 0) {
        built.pop()
      }
      built.push(point)
    }
    built.pop()
    return built
  }

  return [...chain(sorted), ...chain([...sorted].reverse())]
}

/**
 * 폴리곤을 `M`·`C`·`Z`의 path로. 직선 하나를 제어점이 그 위에 얹힌 삼차곡선으로
 * 적는 것은 취향이 아니라 계약이다 — 채움 집계의 path 워커가 `M`과 `C`만 읽는다
 * (`colouring.ts`의 같은 제약).
 */
function polygonPath(polygon: readonly StagePoint[]): string {
  const round = (value: number) => Math.round(value)
  const segment = (from: StagePoint, to: StagePoint) => {
    const cx1 = from.x + (to.x - from.x) / 3
    const cy1 = from.y + (to.y - from.y) / 3
    const cx2 = from.x + ((to.x - from.x) * 2) / 3
    const cy2 = from.y + ((to.y - from.y) * 2) / 3
    return ` C ${round(cx1)} ${round(cy1)} ${round(cx2)} ${round(cy2)} ${round(to.x)} ${round(to.y)}`
  }

  const start = polygon[0]
  let d = `M ${round(start.x)} ${round(start.y)}`
  for (let i = 1; i < polygon.length; i += 1) d += segment(polygon[i - 1], polygon[i])
  d += segment(polygon[polygon.length - 1], start)
  return `${d} Z`
}

function placeholderFor(theme: ThemeSlug): SilhouetteArt {
  const points = colouringArtFor(theme).regions.flatMap((region) =>
    samplePath(region.d.replace(/[Zz]/g, '')),
  )
  const outline = polygonPath(convexHull(points))

  return { theme, silhouette: outline, outlines: [outline] }
}

/** 임시 — 강아지. 다음 아트 라운드에서 실작으로 교체한다. */
export const DOG_SILHOUETTE: SilhouetteArt = placeholderFor('dog')
/** 임시 — 물고기. 다음 아트 라운드에서 실작으로 교체한다. */
export const FISH_SILHOUETTE: SilhouetteArt = placeholderFor('fish')
/** 임시 — 나비. 다음 아트 라운드에서 실작으로 교체한다. */
export const BUTTERFLY_SILHOUETTE: SilhouetteArt = placeholderFor('butterfly')
/** 임시 — 사과. 다음 아트 라운드에서 실작으로 교체한다. */
export const APPLE_SILHOUETTE: SilhouetteArt = placeholderFor('apple')
/** 임시 — 꽃. 다음 아트 라운드에서 실작으로 교체한다. */
export const FLOWER_SILHOUETTE: SilhouetteArt = placeholderFor('flower')

/** 아직 실작이 오지 않은 테마 — 검수 화면이 “임시”라고 적기 위해 쓴다. */
export const PLACEHOLDER_THEMES: readonly ThemeSlug[] = [
  'dog',
  'fish',
  'butterfly',
  'apple',
  'flower',
]
