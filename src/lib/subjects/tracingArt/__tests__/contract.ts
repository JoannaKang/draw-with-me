import { expect, it } from 'vitest'

import { GUIDE_WIDTH, STAGE_VIEWBOX, type TracingArt } from '../../tracing'
import { polylineLength, samplePath } from '../../../tracing/centreline'

/**
 * 따라 그리기 자산의 공통 계약 검사 — 여덟 테마가 같은 잣대를 지난다.
 *
 * The plan contract is checked by a person at drawing time (decision 025 /
 * D-30), so this file only catches the parts a person cannot eyeball: a stroke
 * that quietly got too short, a stroke that slid off the stage, an anchor index
 * left pointing at nothing. Shape is not testable and is not tested — 종 정체성은
 * 실루엣 수준이면 충분하다는 결정 039의 판단도 사람의 검수 몫이다.
 *
 * 인접 획 2W(계약 5항)도 여기 없다. 접합부(다리가 배에서 시작하는 T자, 바퀴가 바닥에서
 * 시작하는 반원)는 결정 039가 명시적으로 예외로 두었고, 예외를 기계가 구분하려면 자산이
 * 접합부를 따로 선언해야 한다 — 그 선언은 지금 어떤 화면도 요구하지 않는다.
 *
 * The centre line is walked by `lib/tracing/centreline` — the same walk the
 * judgement engine measures against, so what this file checks is what the
 * engine will see (jsdom has no `getTotalLength`).
 */

/** 최소 획 길이 — 무대 짧은 변의 25% (계약 4항, 결정 039 개정판). */
const MINIMUM_STROKE = STAGE_VIEWBOX.height * 0.25

/** 밴드가 무대 안에 있으려면 중심선은 가장자리에서 W/2 들어와 있어야 한다 (요구 8). */
const INSET = GUIDE_WIDTH / 2

/** 한 테마의 따라 그리기 자산이 계약을 지키는지 — `describe` 안에서 부른다. */
export function itKeepsTheTracingContract(art: TracingArt) {
  it('has three to five strokes (도안 계약 1항)', () => {
    expect(art.strokes.length).toBeGreaterThanOrEqual(3)
    expect(art.strokes.length).toBeLessThanOrEqual(5)
  })

  it('points its anchor at a stroke that exists (play-loop §9.1 요구 4)', () => {
    expect(Number.isInteger(art.anchor)).toBe(true)
    expect(art.anchor).toBeGreaterThanOrEqual(0)
    expect(art.anchor).toBeLessThan(art.strokes.length)
  })

  it('gives every stroke a centre line with a direction (요구 2·3)', () => {
    for (const stroke of art.strokes) {
      expect(stroke.d.trim()).not.toBe('')
      expect(stroke.d.trim().startsWith('M')).toBe(true)
      expect(samplePath(stroke.d).length).toBeGreaterThan(1)
    }
  })

  it('keeps every stroke past the minimum length (도안 계약 4항)', () => {
    for (const stroke of art.strokes) {
      expect(polylineLength(samplePath(stroke.d))).toBeGreaterThanOrEqual(MINIMUM_STROKE)
    }
  })

  it('draws the whole guide band inside the stage (요구 8)', () => {
    for (const stroke of art.strokes) {
      for (const { x, y } of samplePath(stroke.d)) {
        expect(x).toBeGreaterThanOrEqual(INSET)
        expect(x).toBeLessThanOrEqual(STAGE_VIEWBOX.width - INSET)
        expect(y).toBeGreaterThanOrEqual(INSET)
        expect(y).toBeLessThanOrEqual(STAGE_VIEWBOX.height - INSET)
      }
    }
  })
}
