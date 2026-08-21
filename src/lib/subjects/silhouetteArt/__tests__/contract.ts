import { expect, it } from 'vitest'

import { distanceToPolyline, samplePath, type StagePoint } from '@/lib/tracing/centreline'
import type { SilhouetteArt } from '@/lib/subjects/silhouette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { ThemeSlug } from '@/lib/subjects/themes'

/**
 * 실루엣 자산의 공통 계약 검사 — 여덟 테마가 같은 잣대를 지난다 (scratch-loop §10.4 A4).
 *
 * **A4가 사람과 기계의 몫을 이미 갈라 놓았다**: R1(알아보임)·R2(표준 자세)·R3(정체성
 * 부위)·R7(내부 선)은 제작 시점에 사람이 눈으로 검수하는 것이고(결정 025 / D-30의 방식
 * 그대로 — `/dev/art/silhouette`가 그 자리다), 테스트가 붙들 수 있는 것은 화면이 없으면
 * 깨지는 기하뿐이다: 닫히는가, 무대 위에 있는가, 윤곽이 경계에서 시작하는가.
 *
 * 그래서 여기에 크기 요구(R5)는 없다. 다섯 테마가 아직 자리표시자이고(§10.2 이행 경로),
 * 자리표시자를 크기로 떨어뜨리면 테스트가 "아직 안 그렸다"를 실패로 부르게 된다 —
 * 그건 이미 아는 사실이지 회귀가 아니다. 다섯이 실작으로 바뀌는 라운드에서 R5·R6이
 * 여기 붙는다.
 */

/** 경계 궤적 판정의 여유 — 무대 단위. 부동소수 오차 위, 눈에 보이는 어긋남 아래. */
const ON_BOUNDARY = 1

const firstPointOf = (d: string): StagePoint | null => samplePath(d)[0] ?? null

const closedPolygon = (d: string): readonly StagePoint[] => {
  const points = samplePath(d.replace(/[Zz]/g, ''))
  if (points.length < 3) return []
  const first = points[0]
  const last = points[points.length - 1]
  return first.x === last.x && first.y === last.y ? points : [...points, first]
}

/** 한 테마의 실루엣 자산이 계약을 지키는지 — `describe` 안에서 부른다. */
export function itKeepsTheSilhouetteContract(art: SilhouetteArt, theme: ThemeSlug) {
  it('names the theme it belongs to', () => {
    expect(art.theme).toBe(theme)
  })

  it('closes the silhouette into one shape (R4)', () => {
    expect(art.silhouette.trim().endsWith('Z')).toBe(true)

    const polygon = closedPolygon(art.silhouette)
    expect(polygon.length).toBeGreaterThan(3)
    expect(polygon[polygon.length - 1]).toEqual(polygon[0])
  })

  it('keeps the silhouette on the stage (R8)', () => {
    const polygon = closedPolygon(art.silhouette)
    const xs = polygon.map((point) => point.x)
    const ys = polygon.map((point) => point.y)

    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...xs)).toBeLessThanOrEqual(STAGE_VIEWBOX.width)
    expect(Math.max(...ys)).toBeLessThanOrEqual(STAGE_VIEWBOX.height)
  })

  it('has something for the reveal to draw (§6.3)', () => {
    expect(art.outlines.length).toBeGreaterThan(0)
    expect(art.outlines.every((outline) => samplePath(outline).length > 1)).toBe(true)
  })

  it('starts the first outline on the silhouette boundary — 공개는 경계부터 긋는다', () => {
    const start = firstPointOf(art.outlines[0])
    expect(start).not.toBeNull()

    expect(distanceToPolyline(start as StagePoint, closedPolygon(art.silhouette)))
      .toBeLessThanOrEqual(ON_BOUNDARY)
  })
}
