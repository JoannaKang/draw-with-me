import { describe, expect, it } from 'vitest'

import { pointInPolygon, regionAt, regionPolygon, regionShapes } from '../regions'
import type { ColouringRegion } from '@/lib/subjects/colouring'

/** 직선 큐빅으로 그린 정사각형. samplePath가 읽는 명령(M·C)만 쓰고 Z로 닫는다. */
const SQUARE =
  'M 100 100 C 300 100 500 100 700 100' +
  ' C 700 300 700 500 700 700' +
  ' C 500 700 300 700 100 700' +
  ' C 100 500 100 300 100 100 Z'

/** 정사각형에서 오른쪽 위 한 귀퉁이를 파먹은 ㄷ자 — 오목한 영역도 구멍은 없다. */
const NOTCHED =
  'M 100 100 C 200 100 300 100 400 100' +
  ' C 400 200 400 300 400 400' +
  ' C 500 400 600 400 700 400' +
  ' C 700 500 700 600 700 700' +
  ' C 500 700 300 700 100 700' +
  ' C 100 500 100 300 100 100 Z'

describe('regionPolygon — 영역 path를 폴리곤으로 (play-loop §9.2 요구 2)', () => {
  it('closes the ring, so the last point is the first one again', () => {
    const polygon = regionPolygon(SQUARE)

    expect(polygon.length).toBeGreaterThan(3)
    expect(polygon[polygon.length - 1]).toEqual(polygon[0])
  })

  it('closes a path that was left open, rather than judging against a gap', () => {
    const open = 'M 100 100 C 300 100 500 100 700 100 C 700 300 700 500 700 700'
    const polygon = regionPolygon(open)

    expect(polygon[polygon.length - 1]).toEqual(polygon[0])
  })

  it('yields no polygon for a path it cannot read, rather than throwing', () => {
    expect(regionPolygon('')).toEqual([])
    expect(regionPolygon('M oops')).toEqual([])
  })
})

describe('pointInPolygon (play-loop §6.2 · §6.5)', () => {
  const square = regionPolygon(SQUARE)

  it('takes a point well inside as inside', () => {
    expect(pointInPolygon({ x: 400, y: 400 }, square)).toBe(true)
  })

  it('takes a point outside as outside', () => {
    expect(pointInPolygon({ x: 50, y: 50 }, square)).toBe(false)
    expect(pointInPolygon({ x: 900, y: 400 }, square)).toBe(false)
  })

  it('takes the boundary itself as inside — ties go to the child (결정 040)', () => {
    expect(pointInPolygon({ x: 100, y: 400 }, square)).toBe(true)
    expect(pointInPolygon({ x: 400, y: 700 }, square)).toBe(true)
    expect(pointInPolygon({ x: 100, y: 100 }, square)).toBe(true)
  })

  it('has no hole in the middle — every enclosed point is inside', () => {
    for (let x = 150; x < 700; x += 50) {
      for (let y = 150; y < 700; y += 50) {
        expect(pointInPolygon({ x, y }, square)).toBe(true)
      }
    }
  })

  it('keeps a concave region concave — the notch is outside, the rest inside', () => {
    const notched = regionPolygon(NOTCHED)

    expect(pointInPolygon({ x: 600, y: 200 }, notched)).toBe(false)
    expect(pointInPolygon({ x: 200, y: 200 }, notched)).toBe(true)
    expect(pointInPolygon({ x: 600, y: 600 }, notched)).toBe(true)
  })

  it('is false for a polygon with nothing in it', () => {
    expect(pointInPolygon({ x: 0, y: 0 }, [])).toBe(false)
  })
})

describe('regionAt — 크레용이 닿은 영역 (play-loop §6.2)', () => {
  const regions: readonly ColouringRegion[] = [
    { slug: 'left', d: SQUARE },
    {
      slug: 'right',
      d:
        'M 900 100 C 1000 100 1100 100 1200 100' +
        ' C 1200 300 1200 500 1200 700' +
        ' C 1100 700 1000 700 900 700' +
        ' C 900 500 900 300 900 100 Z',
    },
  ]
  const shapes = regionShapes(regions)

  it('names the region the point landed in', () => {
    expect(regionAt(shapes, { x: 400, y: 400 })).toBe('left')
    expect(regionAt(shapes, { x: 1000, y: 400 })).toBe('right')
  })

  it('names nothing on the bare paper between the regions (§6.5 — 자유 낙서)', () => {
    expect(regionAt(shapes, { x: 800, y: 400 })).toBeNull()
    expect(regionAt(shapes, { x: 400, y: 950 })).toBeNull()
  })

  it('gives each area a bloom that reaches its far end from anywhere inside it', () => {
    for (const shape of shapes) {
      for (const from of shape.polygon) {
        for (const to of shape.polygon) {
          expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeLessThanOrEqual(shape.reach)
        }
      }
    }
  })
})
