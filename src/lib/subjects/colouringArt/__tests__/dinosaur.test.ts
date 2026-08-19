import { describe, expect, it } from 'vitest'

import { DINOSAUR_COLOURING } from '../dinosaur'
import { regionAt, regionPolygon, regionShapes } from '@/lib/paint/regions'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * 색칠 자산 계약 (play-loop §9.2, 도안 계약 8·9항).
 *
 * 제작 시점에 사람이 검수하는 것들(색을 정하지 않는다·선보다 넉넉하다)은 여기서 재지
 * 못한다. What a test can hold is the geometry the screen breaks without: areas
 * that close, areas that stay on the paper, and areas big enough for a
 * two-year-old to hit.
 */

/** 아이 탭 타깃 — 무대 짧은 변의 20% (결정 039의 무대 기준 · 계약 9항). */
const CHILD_TARGET = STAGE_VIEWBOX.height * 0.2

const bounds = (polygon: readonly StagePoint[]) => ({
  left: Math.min(...polygon.map((point) => point.x)),
  right: Math.max(...polygon.map((point) => point.x)),
  top: Math.min(...polygon.map((point) => point.y)),
  bottom: Math.max(...polygon.map((point) => point.y)),
})

/** 폴리곤의 무게중심 — 이 자산의 영역은 전부 볼록에 가까워 안쪽 한 점으로 쓸 수 있다. */
const centre = (polygon: readonly StagePoint[]): StagePoint => ({
  x: polygon.reduce((sum, point) => sum + point.x, 0) / polygon.length,
  y: polygon.reduce((sum, point) => sum + point.y, 0) / polygon.length,
})

describe('DINOSAUR_COLOURING — 색칠 레이어 계약', () => {
  const regions = DINOSAUR_COLOURING.regions

  it('belongs to the dinosaur theme', () => {
    expect(DINOSAUR_COLOURING.theme).toBe('dinosaur')
  })

  it('has between three and six areas (계약 8항)', () => {
    expect(regions.length).toBeGreaterThanOrEqual(3)
    expect(regions.length).toBeLessThanOrEqual(6)
  })

  it('gives every area a slug of its own (요구 1)', () => {
    const slugs = regions.map((region) => region.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(slugs.every((slug) => slug.length > 0)).toBe(true)
  })

  it('closes every area (요구 2)', () => {
    for (const region of regions) {
      expect(region.d.trim().endsWith('Z')).toBe(true)

      const polygon = regionPolygon(region.d)
      expect(polygon.length).toBeGreaterThan(3)
      expect(polygon[polygon.length - 1]).toEqual(polygon[0])
    }
  })

  it('keeps every area on the stage (요구 8)', () => {
    for (const region of regions) {
      const box = bounds(regionPolygon(region.d))
      expect(box.left).toBeGreaterThanOrEqual(0)
      expect(box.top).toBeGreaterThanOrEqual(0)
      expect(box.right).toBeLessThanOrEqual(STAGE_VIEWBOX.width)
      expect(box.bottom).toBeLessThanOrEqual(STAGE_VIEWBOX.height)
    }
  })

  it('leaves every area wide enough for a child to hit (요구 3 · 계약 9항)', () => {
    for (const region of regions) {
      const box = bounds(regionPolygon(region.d))
      expect(box.right - box.left).toBeGreaterThanOrEqual(CHILD_TARGET)
      expect(box.bottom - box.top).toBeGreaterThanOrEqual(CHILD_TARGET)
    }
  })

  it('lets each area be filled at its own middle, and claims no other one', () => {
    const shapes = regionShapes(regions)

    for (const shape of shapes) {
      expect(regionAt(shapes, centre(shape.polygon))).toBe(shape.slug)
    }
  })

  it('leaves the margins of the paper unpainted — 여백은 영역이 아니다 (요구 7)', () => {
    const shapes = regionShapes(regions)

    expect(regionAt(shapes, { x: 40, y: 40 })).toBeNull()
    expect(regionAt(shapes, { x: STAGE_VIEWBOX.width - 40, y: STAGE_VIEWBOX.height - 40 }))
      .toBeNull()
  })
})
