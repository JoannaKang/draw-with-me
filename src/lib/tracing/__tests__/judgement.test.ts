import { describe, expect, it } from 'vitest'

import { samplePath, type StagePoint } from '../centreline'
import {
  ALLOW_RADIUS_FACTOR,
  NARROW_DISTANCE_FACTOR,
  NARROW_RADIUS_FACTOR,
  STROKE_COMPLETE_FRACTION,
  STROKE_TOUCH_FRACTION,
  TOTAL_COMPLETE_FRACTION,
  createTracingJudge,
  type TracingJudge,
  type TracingProgress,
} from '../judgement'
import { GUIDE_WIDTH, type TracingArt, type TracingStroke } from '../../subjects/tracing'
import { DINOSAUR_TRACING } from '../../subjects/tracingArt/dinosaur'

const W = GUIDE_WIDTH

/**
 * A straight stroke, written as the cubic that a straight line elevates to
 * (control points on the thirds), so the fixtures stay hand-computable.
 */
const line = (x1: number, y1: number, x2: number, y2: number): TracingStroke => ({
  d:
    `M ${x1} ${y1} C ` +
    `${x1 + (x2 - x1) / 3} ${y1 + (y2 - y1) / 3} ` +
    `${x1 + (2 * (x2 - x1)) / 3} ${y1 + (2 * (y2 - y1)) / 3} ` +
    `${x2} ${y2}`,
})

const art = (...strokes: TracingStroke[]): TracingArt => ({
  theme: 'dinosaur',
  anchor: 0,
  strokes,
})

/** 한 궤적을 그린다 — 첫 점은 포인터 다운, 나머지는 이동. */
const draw = (judge: TracingJudge, points: readonly StagePoint[]): TracingProgress => {
  points.forEach((point, index) => {
    if (index === 0) judge.beginStroke(point)
    else judge.extendStroke(point)
  })
  return judge.progress()
}

/** 두 점 사이를 촘촘히 — 포인터가 천천히 지나간 궤적. */
const walk = (from: StagePoint, to: StagePoint, steps = 60): StagePoint[] =>
  Array.from({ length: steps + 1 }, (_, index) => ({
    x: from.x + ((to.x - from.x) * index) / steps,
    y: from.y + ((to.y - from.y) * index) / steps,
  }))

const spanTotal = (progress: TracingProgress, stroke = 0) =>
  progress.strokes[stroke].spans.reduce((total, span) => total + (span.end - span.start), 0)

/** 두 점만 있는 궤적 — 한 선분으로 단번에 지나간다. */
const dash = (judge: TracingJudge, from: StagePoint, to: StagePoint): TracingProgress =>
  draw(judge, [from, to])

/** 무대를 가로지르는 한 획 — 길이 600. */
const SOLO = art(line(200, 500, 800, 500))

describe('judgement constants', () => {
  it('carries the values decision 038 / D-44 · D-47 fixed', () => {
    expect(ALLOW_RADIUS_FACTOR).toBe(1.5)
    expect(NARROW_DISTANCE_FACTOR).toBe(3)
    expect(NARROW_RADIUS_FACTOR).toBe(0.45)
  })

  /*
   * 결정 050 — 오너의 실기기 관찰이 결정 038·040·047의 "낮추는 쪽으로만"을 개정했다.
   * 등과 배만 그린 공룡이 다리까지 저절로 그려지는 것을 보고 "스스로 그린다는 느낌이
   * 안 든다"고 했다. 그래서 방향 고정 테스트를 값 고정 테스트로 바꾼다 — 이 세 숫자는
   * 이제 임의로 움직일 수 없고, 움직이려면 결정 기록을 다시 쓴다.
   */
  it('holds the three thresholds decision 050 fixed', () => {
    expect(STROKE_COMPLETE_FRACTION).toBe(0.8)
    expect(TOTAL_COMPLETE_FRACTION).toBe(0.65)
    expect(STROKE_TOUCH_FRACTION).toBe(0.25)
  })

  it('keeps the whole-picture threshold inside PRD 3장의 60~70% 구간', () => {
    expect(TOTAL_COMPLETE_FRACTION).toBeGreaterThanOrEqual(0.6)
    expect(TOTAL_COMPLETE_FRACTION).toBeLessThanOrEqual(0.7)
  })
})

describe('coverage along the centre line', () => {
  it('starts at nothing', () => {
    const progress = createTracingJudge(SOLO).progress()

    expect(progress.strokes[0].covered).toBe(0)
    expect(progress.strokes[0].complete).toBe(false)
    expect(progress.strokes[0].spans).toEqual([])
    expect(progress.total).toBe(0)
    expect(progress.complete).toBe(false)
  })

  it('covers the stroke and the picture when the child runs down the centre line', () => {
    const progress = draw(createTracingJudge(SOLO), walk({ x: 200, y: 500 }, { x: 800, y: 500 }))

    expect(progress.strokes[0].complete).toBe(true)
    expect(progress.strokes[0].spans).toHaveLength(1)
    expect(progress.total).toBeCloseTo(1, 6)
    expect(progress.complete).toBe(true)
  })

  it('stops measuring the moment the stroke completes — the rest is the render\u2019s job', () => {
    // covered is what was measured, not what the stroke is worth: a complete
    // stroke counts as its whole length in `total` (D-47) while `covered` and
    // `spans` stay the record of where the child actually went (§5.3 ②).
    const progress = draw(createTracingJudge(SOLO), walk({ x: 200, y: 500 }, { x: 800, y: 500 }))

    expect(progress.strokes[0].covered).toBeGreaterThanOrEqual(STROKE_COMPLETE_FRACTION)
    expect(progress.strokes[0].covered).toBeLessThan(1)
  })

  it('reaches 1.5 W past where the pointer stopped — the trajectory has ends too', () => {
    // 200 → 350 with a 150 allowance is the centre line as far as 500: half of it.
    const progress = draw(createTracingJudge(SOLO), walk({ x: 200, y: 500 }, { x: 350, y: 500 }))

    expect(progress.strokes[0].covered).toBeCloseTo(0.5, 1)
    expect(progress.strokes[0].complete).toBe(false)
  })

  it('counts nothing for a line drawn past the allowance radius', () => {
    const outside = 1.5 * W + 0.1
    const progress = draw(
      createTracingJudge(SOLO),
      walk({ x: 100, y: 500 + outside }, { x: 900, y: 500 + outside }),
    )

    expect(progress.strokes[0].covered).toBe(0)
    expect(progress.strokes[0].spans).toEqual([])
    expect(progress.total).toBe(0)
  })

  it('counts a line drawn exactly at 1.5 W — the radius includes its own edge', () => {
    const progress = dash(
      createTracingJudge(SOLO),
      { x: 100, y: 500 + 1.5 * W },
      { x: 900, y: 500 + 1.5 * W },
    )

    expect(progress.strokes[0].covered).toBeCloseTo(1, 6)
  })

  it('keeps the covered length and the spans in agreement', () => {
    const progress = draw(createTracingJudge(SOLO), walk({ x: 200, y: 500 }, { x: 470, y: 500 }))

    expect(spanTotal(progress)).toBeCloseTo(progress.strokes[0].covered, 9)
  })
})

describe('radius narrowing beside a neighbouring stroke (D-44)', () => {
  // Two parallel strokes 2 W apart: D = 200 < 3 W, so R = 0.45 × 200 = 90 on both.
  const PARALLEL = art(line(200, 400, 800, 400), line(200, 600, 800, 600))

  it('still counts a line inside the narrowed radius', () => {
    const progress = dash(
      createTracingJudge(PARALLEL),
      { x: 100, y: 400 + 89 },
      { x: 900, y: 400 + 89 },
    )

    expect(progress.strokes[0].covered).toBeCloseTo(1, 6)
    expect(progress.strokes[1].covered).toBe(0)
  })

  it('counts nothing between the two strokes, where 1.5 W alone would have counted both', () => {
    // 95 units from one stroke and 105 from the other: inside 1.5 W of both,
    // outside 0.45 D of either. The neighbour is what narrows the allowance.
    const progress = dash(createTracingJudge(PARALLEL), { x: 100, y: 495 }, { x: 900, y: 495 })

    expect(progress.strokes[0].covered).toBe(0)
    expect(progress.strokes[1].covered).toBe(0)
    expect(progress.total).toBe(0)
  })

  it('leaves the full 1.5 W where the neighbour is 3 W away or further', () => {
    // D = 3 W exactly: not narrowed, so the two allowances meet along the middle.
    const APART = art(line(200, 350, 800, 350), line(200, 650, 800, 650))
    const progress = dash(createTracingJudge(APART), { x: 100, y: 500 }, { x: 900, y: 500 })

    expect(progress.strokes[0].covered).toBeCloseTo(1, 6)
    expect(progress.strokes[1].covered).toBeCloseTo(1, 6)
  })

  it('credits both strokes for one line where the two allowances meet — no attribution', () => {
    const APART = art(line(200, 350, 800, 350), line(200, 650, 800, 650))
    const progress = dash(createTracingJudge(APART), { x: 100, y: 500 }, { x: 900, y: 500 })

    expect(progress.strokes[0].complete).toBe(true)
    expect(progress.strokes[1].complete).toBe(true)
    expect(progress.complete).toBe(true)
  })
})

describe('the shape of a trajectory (D-44)', () => {
  it('caps the stroke ends — a line drawn past the end still reaches it', () => {
    const progress = dash(createTracingJudge(SOLO), { x: 860, y: 500 }, { x: 1000, y: 500 })
    const spans = progress.strokes[0].spans

    expect(progress.strokes[0].covered).toBeGreaterThan(0)
    expect(spans[spans.length - 1].end).toBeCloseTo(1, 6)
  })

  it('judges the line between pointer samples, so a fast stroke loses nothing', () => {
    // Two pointer points against two hundred, over the same ground.
    const fast = dash(createTracingJudge(SOLO), { x: 200, y: 500 }, { x: 350, y: 500 })
    const slow = draw(createTracingJudge(SOLO), walk({ x: 200, y: 500 }, { x: 350, y: 500 }, 200))

    expect(fast.strokes[0].covered).toBeCloseTo(slow.strokes[0].covered, 9)
    expect(fast.strokes[0].spans).toEqual(slow.strokes[0].spans)
  })

  it('finishes a whole stroke drawn in one flick', () => {
    const progress = dash(createTracingJudge(SOLO), { x: 200, y: 500 }, { x: 800, y: 500 })

    expect(progress.strokes[0].covered).toBeCloseTo(1, 6)
    expect(progress.strokes[0].complete).toBe(true)
  })

  it('does not add anything up twice when the child goes over the same place again', () => {
    const judge = createTracingJudge(SOLO)
    const once = draw(judge, walk({ x: 200, y: 500 }, { x: 400, y: 500 })).strokes[0].covered

    for (let pass = 0; pass < 10; pass += 1) {
      draw(judge, walk({ x: 200, y: 500 }, { x: 400, y: 500 }))
      draw(judge, walk({ x: 400, y: 500 }, { x: 200, y: 500 }))
    }

    expect(judge.progress().strokes[0].covered).toBe(once)
    expect(judge.progress().strokes[0].complete).toBe(false)
  })
})

describe('stroke completion (D-47, 결정 050으로 임계 개정)', () => {
  it('leaves the last fifth to the child — 70%는 아직 완성이 아니다', () => {
    // 200 → 470, plus the 150-unit allowance past the pointer, is 70% of the
    // 600-unit stroke: over the old 65% and under the new 80%.
    const judge = createTracingJudge(SOLO)
    const nearly = draw(judge, walk({ x: 200, y: 500 }, { x: 470, y: 500 })).strokes[0]

    expect(nearly.covered).toBeCloseTo(0.7, 1)
    expect(nearly.covered).toBeGreaterThan(0.65)
    expect(nearly.complete).toBe(false)

    // 470 → 530 carries it past 80%, and there the stroke joins itself up.
    const finished = draw(judge, walk({ x: 470, y: 500 }, { x: 530, y: 500 })).strokes[0]

    expect(finished.covered).toBeGreaterThanOrEqual(STROKE_COMPLETE_FRACTION)
    expect(finished.complete).toBe(true)
  })

  it('completes at 80% and stays complete', () => {
    // 200 → 620 covers the centre line as far as 770: 95% of the stroke.
    const judge = createTracingJudge(SOLO)
    const progress = draw(judge, walk({ x: 200, y: 500 }, { x: 620, y: 500 }))

    expect(progress.strokes[0].covered).toBeGreaterThanOrEqual(STROKE_COMPLETE_FRACTION)
    expect(progress.strokes[0].complete).toBe(true)

    draw(judge, walk({ x: 100, y: 900 }, { x: 900, y: 900 }))
    expect(judge.progress().strokes[0].complete).toBe(true)
  })

  it('drops out of the judgement once complete — going over it again changes nothing', () => {
    const judge = createTracingJudge(SOLO)
    const atCompletion = draw(judge, walk({ x: 200, y: 500 }, { x: 620, y: 500 })).strokes[0]

    const after = draw(judge, walk({ x: 620, y: 500 }, { x: 800, y: 500 })).strokes[0]

    expect(after.covered).toBe(atCompletion.covered)
    expect(after.spans).toEqual(atCompletion.spans)
  })

  it('counts a complete stroke at its full length towards the total', () => {
    // 600 long + 200 long. Finishing the short one alone is 200 / 800 of the art.
    const judge = createTracingJudge(art(line(200, 200, 800, 200), line(300, 800, 500, 800)))
    const progress = draw(judge, walk({ x: 300, y: 800 }, { x: 500, y: 800 }))

    expect(progress.strokes[1].complete).toBe(true)
    expect(progress.total).toBeCloseTo(0.25, 6)
    expect(progress.complete).toBe(false)
  })
})

describe('the whole picture (D-47 · play-loop §5.2 · 결정 050)', () => {
  /**
   * 세 획 각각 길이 1200. 반경(150)이 획 길이의 12.5%라 "스쳤다"와 "지나갔다"가
   * 갈린다 — 600짜리 획에서는 한 번 닿기만 해도 반경만으로 25%가 된다.
   */
  const THREE = art(line(100, 200, 1300, 200), line(100, 550, 1300, 550), line(100, 900, 1300, 900))

  const traceWhole = (judge: TracingJudge, y: number) =>
    draw(judge, walk({ x: 100, y }, { x: 1300, y }))

  /** 획 하나를 조금만 — 시작점에서 `units`만큼 지나간다. */
  const nudge = (judge: TracingJudge, y: number, units: number) =>
    draw(judge, walk({ x: 100, y }, { x: 100 + units, y }))

  it('does not complete on two strokes out of three while the third is untouched', () => {
    // 길이 가중으로는 2/3 = 67%로 임계를 넘지만, 아이가 한 번도 손대지 않은 획이
    // 남아 있다 — 그 획이 저절로 그려지는 것이 오너가 본 장면이다 (결정 050).
    const judge = createTracingJudge(THREE)

    traceWhole(judge, 200)
    traceWhole(judge, 550)

    expect(judge.progress().total).toBeCloseTo(2 / 3, 6)
    expect(judge.progress().total).toBeGreaterThanOrEqual(TOTAL_COMPLETE_FRACTION)
    expect(judge.progress().complete).toBe(false)
  })

  it('completes once the last stroke has been passed by a quarter', () => {
    const judge = createTracingJudge(THREE)
    traceWhole(judge, 200)
    traceWhole(judge, 550)

    // 200 units of pointer plus the 150-unit allowance is 350 / 1200 = 29% — 이 획을
    // 지났다고 할 만한 만큼이지 완성한 것은 아니다.
    const progress = nudge(judge, 900, 200)

    expect(progress.strokes[2].covered).toBeGreaterThanOrEqual(STROKE_TOUCH_FRACTION)
    expect(progress.strokes[2].complete).toBe(false)
    expect(progress.complete).toBe(true)
  })

  it('does not take a glancing touch as having drawn that stroke', () => {
    const judge = createTracingJudge(THREE)
    traceWhole(judge, 200)
    traceWhole(judge, 550)

    // 60 units — 반경까지 더해도 210 / 1200 = 17.5%. 스친 것이지 지나간 것이 아니다.
    const progress = nudge(judge, 900, 60)

    expect(progress.strokes[2].covered).toBeGreaterThan(0)
    expect(progress.strokes[2].covered).toBeLessThan(STROKE_TOUCH_FRACTION)
    expect(progress.complete).toBe(false)
  })

  it('keeps the whole picture complete once it has been complete', () => {
    const judge = createTracingJudge(THREE)
    traceWhole(judge, 200)
    traceWhole(judge, 550)
    nudge(judge, 900, 200)

    draw(judge, [{ x: -900, y: -900 }, { x: Number.NaN, y: 5 }])

    expect(judge.progress().complete).toBe(true)
  })
})

describe('spans — what the S3 render fills in (play-loop §5.3 ①)', () => {
  /** 길이 1200 — 두 조각 사이에 반경 두 개보다 넓은 틈을 낼 수 있는 획. */
  const LONG = art(line(100, 500, 1300, 500))

  it('keeps them sorted, separate, and merges them as the gap is closed', () => {
    const judge = createTracingJudge(LONG)

    draw(judge, walk({ x: 100, y: 500 }, { x: 200, y: 500 }))
    const twoPieces = draw(judge, walk({ x: 700, y: 500 }, { x: 800, y: 500 })).strokes[0]

    expect(twoPieces.spans).toHaveLength(2)
    expect(twoPieces.spans[0].start).toBeCloseTo(0, 6)
    expect(twoPieces.spans[0].start).toBeLessThan(twoPieces.spans[0].end)
    expect(twoPieces.spans[0].end).toBeLessThan(twoPieces.spans[1].start)
    expect(spanTotal(judge.progress())).toBeCloseTo(twoPieces.covered, 9)

    const joined = draw(judge, walk({ x: 450, y: 500 }, { x: 470, y: 500 })).strokes[0]

    expect(joined.spans).toHaveLength(1)
    expect(joined.spans[0].start).toBeCloseTo(0, 6)
    expect(joined.spans[0].end).toBeGreaterThan(twoPieces.spans[1].end - 1e-9)
    expect(spanTotal(judge.progress())).toBeCloseTo(joined.covered, 9)
  })
})

describe('the dinosaur (실자산)', () => {
  it('completes every stroke and the picture when its centre lines are traced', () => {
    const judge = createTracingJudge(DINOSAUR_TRACING)

    for (const stroke of DINOSAUR_TRACING.strokes) {
      draw(judge, samplePath(stroke.d))
    }

    const progress = judge.progress()
    expect(progress.strokes).toHaveLength(DINOSAUR_TRACING.strokes.length)
    for (const stroke of progress.strokes) {
      expect(stroke.complete).toBe(true)
    }
    expect(progress.total).toBeCloseTo(1, 6)
    expect(progress.complete).toBe(true)
  })

  it('does not draw the legs for a child who only drew the back and the belly (결정 050)', () => {
    // 오너가 실기기에서 본 장면 그대로: 등(1253u) + 배(754u)는 길이 가중 77%라 옛
    // 규칙에서는 여기서 전체 완성이 발동했고, 손대지 않은 다리 두 개가 저절로 그려졌다.
    const judge = createTracingJudge(DINOSAUR_TRACING)

    draw(judge, samplePath(DINOSAUR_TRACING.strokes[0].d))
    draw(judge, samplePath(DINOSAUR_TRACING.strokes[1].d))

    const progress = judge.progress()
    expect(progress.total).toBeGreaterThanOrEqual(TOTAL_COMPLETE_FRACTION)
    expect(progress.strokes[2].covered).toBe(0)
    expect(progress.strokes[3].covered).toBe(0)
    expect(progress.complete).toBe(false)
  })

  it('finishes the dinosaur once every stroke has been passed, legs included', () => {
    const judge = createTracingJudge(DINOSAUR_TRACING)

    draw(judge, samplePath(DINOSAUR_TRACING.strokes[0].d))
    draw(judge, samplePath(DINOSAUR_TRACING.strokes[1].d))

    // 다리는 끝까지 갈 것도 없다 — 4분의 1씩만 지나가면 나머지는 이어 그려진다.
    for (const index of [2, 3]) {
      const spine = samplePath(DINOSAUR_TRACING.strokes[index].d)
      draw(judge, spine.slice(0, Math.ceil(spine.length / 4)))
    }

    const progress = judge.progress()
    for (const index of [2, 3]) {
      expect(progress.strokes[index].covered).toBeGreaterThanOrEqual(STROKE_TOUCH_FRACTION)
    }
    expect(progress.complete).toBe(true)
  })

  it('counts nothing for a scribble across an empty corner of the stage', () => {
    const judge = createTracingJudge(DINOSAUR_TRACING)
    const progress = draw(judge, walk({ x: 60, y: 950 }, { x: 300, y: 980 }))

    expect(progress.total).toBe(0)
  })
})

describe('no input can break the judge (CLAUDE.md rule 4)', () => {
  it('treats a move with no pointer down as the start of a trajectory', () => {
    const judge = createTracingJudge(SOLO)

    judge.extendStroke({ x: 200, y: 500 })
    judge.extendStroke({ x: 800, y: 500 })

    expect(judge.progress().strokes[0].covered).toBeCloseTo(1, 6)
  })

  it('ignores points that are not numbers and carries on', () => {
    const judge = createTracingJudge(SOLO)

    judge.beginStroke({ x: Number.NaN, y: Number.NaN })
    judge.extendStroke({ x: Infinity, y: 500 })
    judge.extendStroke({ x: 400, y: Number.NaN })
    expect(judge.progress().total).toBe(0)

    draw(judge, walk({ x: 200, y: 500 }, { x: 800, y: 500 }))
    expect(judge.progress().complete).toBe(true)
  })

  it('handles an artwork with no strokes at all', () => {
    const judge = createTracingJudge(art())
    const progress = draw(judge, walk({ x: 200, y: 500 }, { x: 800, y: 500 }))

    expect(progress.strokes).toEqual([])
    expect(progress.total).toBe(0)
    expect(progress.complete).toBe(false)
  })

  it('handles a stroke whose path cannot be read', () => {
    const judge = createTracingJudge(art({ d: '' }, { d: 'Z 1 2' }, line(200, 500, 800, 500)))
    const progress = draw(judge, walk({ x: 200, y: 500 }, { x: 800, y: 500 }))

    expect(progress.strokes[0].covered).toBe(0)
    expect(progress.strokes[0].complete).toBe(false)
    expect(progress.strokes[2].complete).toBe(true)
    expect(progress.complete).toBe(true)
  })

  it('handles coordinates far off the stage', () => {
    const judge = createTracingJudge(SOLO)
    const progress = draw(judge, [
      { x: -1e6, y: -1e6 },
      { x: 1e6, y: 1e6 },
    ])

    expect(Number.isFinite(progress.total)).toBe(true)
    expect(progress.total).toBeGreaterThanOrEqual(0)
    expect(progress.total).toBeLessThanOrEqual(1)
  })

  it('reads the same twice — progress() judges nothing', () => {
    const judge = createTracingJudge(SOLO)
    draw(judge, walk({ x: 200, y: 500 }, { x: 500, y: 500 }))

    expect(judge.progress()).toEqual(judge.progress())
  })
})
