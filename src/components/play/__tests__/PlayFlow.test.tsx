import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ARRIVING_MS } from '../AliveBoard'
import { MAKING_MS } from '../MakingScene'
import { PlayFlow, nextStage, type PlayStage } from '../PlayFlow'
import { POP_MS } from '@/components/subjects/SubjectBoards'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { regionShapes } from '@/lib/paint/regions'
import { colouringArtFor, tracingArtFor } from '@/lib/subjects/artRegistry'
import type { ThemeSlug } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

function mountFlow(paused = false) {
  return render(
    <LocaleProvider>
      <PlayFlow paused={paused} />
    </LocaleProvider>,
  )
}

function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

/** S1a → S1b → 확정. 도장 한 박자가 두 번 (§6.6 · §6.10). */
function confirm(theme: string, card = 'plain') {
  fireEvent.click(screen.getByTestId(`theme-card-${theme}`))
  tick(POP_MS)
  fireEvent.click(screen.getByTestId(`variation-card-${card}`))
  tick(POP_MS)
}

/** 무대 한 변이 viewBox 한 칸 — jsdom에는 레이아웃이 없다. */
function measure(element: HTMLElement) {
  element.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: STAGE_VIEWBOX.width,
      bottom: STAGE_VIEWBOX.height,
      width: STAGE_VIEWBOX.width,
      height: STAGE_VIEWBOX.height,
      toJSON: () => ({}),
    }) as DOMRect

  return element
}

/** 어느 영역 안의 한 점 — 채움이 일어나는 자리 (§6.2). */
function insideFirstRegion(theme: ThemeSlug): StagePoint {
  const region = colouringArtFor(theme).regions[0]!
  const polygon = regionShapes([region])[0]!.polygon
  return {
    x: polygon.reduce((sum, point) => sum + point.x, 0) / polygon.length,
    y: polygon.reduce((sum, point) => sum + point.y, 0) / polygon.length,
  }
}

/** 크레용을 한 번 댄다 — 그래야 「움직여 봐!」 모서리가 나타난다 (§6.7). */
function paintOne(theme: ThemeSlug) {
  const paint = measure(screen.getByTestId('paint-surface'))
  const at = insideFirstRegion(theme)

  fireEvent.pointerDown(paint, {
    pointerId: 1,
    pointerType: 'pen',
    clientX: at.x,
    clientY: at.y,
  })
  fireEvent.pointerUp(paint, { pointerId: 1, pointerType: 'pen', clientX: at.x, clientY: at.y })
}

/** S3에서 한 획 긋는다 — 밴드를 지나든 아니든 종이에는 남는다 (§5.6). */
function traceOne() {
  const surface = measure(screen.getByTestId('tracing-surface'))
  fireEvent.pointerDown(surface, { pointerId: 1, pointerType: 'pen', clientX: 90, clientY: 940 })
  fireEvent.pointerMove(surface, { pointerId: 1, pointerType: 'pen', clientX: 240, clientY: 960 })
  fireEvent.pointerUp(surface, { pointerId: 1, pointerType: 'pen', clientX: 240, clientY: 960 })
}

beforeEach(() => {
  vi.useFakeTimers()
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
  drawingsStore.beginSession()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('PlayFlow — 한 바퀴 (play-loop §2.2 · 결정 038)', () => {
  it('S1에서 시작한다 — 아직 종이가 없다', () => {
    mountFlow()

    expect(screen.getByTestId('subject-boards')).toBeInTheDocument()
    expect(screen.queryByTestId('play-stage')).toBeNull()
  })

  it('카드가 확정되면 크레용이 종이 위로 올라온다 (S2)', () => {
    mountFlow()

    confirm('dinosaur')

    expect(screen.getByTestId('making-scene')).toBeInTheDocument()
    expect(screen.queryByTestId('subject-boards')).toBeNull()
    // 아직 도안은 보이지 않는다 — 기대 구간이다 (§3.3).
    expect(screen.queryByTestId(/^tracing-guide-/)).toBeNull()
  })

  it('1.2초가 지나면 가이드가 한꺼번에 떠오르고 화살표가 따라 들어온다 (§3.3 / D-42)', () => {
    mountFlow()
    confirm('dinosaur')

    tick(MAKING_MS)

    const guide = screen.getByTestId(`tracing-guide-${tracingArtFor('dinosaur').theme}`)
    expect(guide).toBeInTheDocument()
    expect(screen.getByTestId('start-arrow')).toBeInTheDocument()
    expect(screen.queryByTestId('making-scene')).toBeNull()

    // 획마다 지연이 붙지 않는다 — 한 겹이 통째로 올라온다 (스태거 금지).
    expect(screen.getByTestId('guide-layer').className).toMatch(/play-guide-reveal/)
    expect(screen.getByTestId('arrow-layer').className).toMatch(/play-arrow-enter/)
  })

  it('크레용 통을 열면 색칠로 넘어간다 (§5.7)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)

    fireEvent.click(screen.getByTestId('crayon-tin'))

    expect(screen.getByTestId('paint-surface')).toBeInTheDocument()
    expect(screen.getByTestId('crayon-red')).toBeInTheDocument()
    // 같은 종이다 — S3의 가이드가 그대로 서 있다 (§2.2).
    expect(screen.getByTestId(/^tracing-guide-/)).toBeInTheDocument()
  })

  it('세 겹이 그대로 무대에 오른다 (§7.2 · 결정 044)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)

    // S3에서 한 획 긋고 통을 연다.
    const surface = measure(screen.getByTestId('tracing-surface'))
    fireEvent.pointerDown(surface, { pointerId: 1, pointerType: 'pen', clientX: 90, clientY: 940 })
    fireEvent.pointerMove(surface, { pointerId: 1, pointerType: 'pen', clientX: 240, clientY: 960 })
    fireEvent.pointerUp(surface, { pointerId: 1, pointerType: 'pen', clientX: 240, clientY: 960 })

    fireEvent.click(screen.getByTestId('crayon-tin'))

    // S4에서 한 곳 칠하고 모서리를 연다.
    paintOne('dinosaur')
    fireEvent.click(screen.getByTestId('paper-corner'))

    expect(screen.getByTestId('alive-artwork')).toBeInTheDocument()
    // 아이가 그은 선도 칠한 색도 다시 그려지지 않고 그대로 따라왔다.
    expect(screen.getByTestId('alive-fills').children.length).toBeGreaterThan(0)
    expect(screen.getByTestId('traced-layer')).toBeInTheDocument()
  })

  it('「또 그리기」는 고르기 테마판으로 돌아간다 (D-39 · §7.5)', () => {
    mountFlow()
    confirm('dinosaur', 'football')
    tick(MAKING_MS)
    fireEvent.click(screen.getByTestId('crayon-tin'))
    paintOne('dinosaur')
    fireEvent.click(screen.getByTestId('paper-corner'))
    tick(ARRIVING_MS)

    fireEvent.click(screen.getByTestId('draw-again'))

    // 되돌아오는 기본 판은 언제나 S1a 테마판이고, 모드는 「고르기」다.
    expect(screen.getByTestId('theme-card-dinosaur')).toBeInTheDocument()
    expect(screen.queryByTestId('variation-card-plain')).toBeNull()
    expect(screen.getByRole('button', { name: '고르기' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByTestId('play-stage')).toBeNull()
  })
})

describe('PlayFlow — 작품 레코드 (play-loop §8.3 · §8.4)', () => {
  it('연출 중에는 아직 종이가 아니다 — S2에서는 레코드가 없다 (§8.1 S2 행)', () => {
    mountFlow()

    confirm('dinosaur')

    expect(drawingsStore.getSnapshot()).toHaveLength(0)
  })

  it('종이가 아이 앞에 놓이면 레코드 하나가 생긴다 (D-58)', () => {
    mountFlow()
    confirm('dinosaur', 'swim')

    tick(MAKING_MS)

    const records = drawingsStore.getSnapshot()
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({
      theme: 'dinosaur',
      variationKey: 'swim',
      /* 변주가 프리셋을 자체 지정한다 — 테마 기본(run)이 아니다 (결정 025). */
      motion: 'swim',
      stage: 'tracing',
      traced: null,
      painted: null,
    })
  })

  it('색칠로 넘어가면 그린 것이 그대로 레코드에 담긴다', () => {
    mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)
    traceOne()

    fireEvent.click(screen.getByTestId('crayon-tin'))

    const record = drawingsStore.getSnapshot()[0]!
    expect(record.stage).toBe('colouring')
    expect(record.traced?.trails.length).toBeGreaterThan(0)
    expect(drawingsStore.getSnapshot()).toHaveLength(1)
  })

  it('살아나면 세 겹이 함께 담긴다 (§8.3 겹 ①②③)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)
    fireEvent.click(screen.getByTestId('crayon-tin'))
    paintOne('dinosaur')

    fireEvent.click(screen.getByTestId('paper-corner'))

    const record = drawingsStore.getSnapshot()[0]!
    expect(record.stage).toBe('alive')
    expect(record.painted?.fills.length).toBeGreaterThan(0)
  })

  it('새 종이는 새 레코드다 — 한 바퀴에 한 장 (§8.4)', () => {
    mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)
    fireEvent.click(screen.getByTestId('crayon-tin'))
    paintOne('dinosaur')
    fireEvent.click(screen.getByTestId('paper-corner'))
    tick(ARRIVING_MS)
    fireEvent.click(screen.getByTestId('draw-again'))

    confirm('cat')
    tick(MAKING_MS)

    const records = drawingsStore.getSnapshot()
    expect(records).toHaveLength(2)
    expect(records[0]!.stage).toBe('alive')
    expect(records[1]).toMatchObject({ theme: 'cat', stage: 'tracing' })
    expect(records[1]!.id).not.toBe(records[0]!.id)
  })

  it('시계가 끝나 무대가 걷혀도 그 시점까지가 레코드에 있다 (§8.1 S3 행)', () => {
    const { unmount } = mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)
    traceOne()

    // 세션 `ended` — 페이지가 S6으로 넘어가면서 놀이 루프가 걷힌다.
    unmount()

    const record = drawingsStore.getSnapshot()[0]!
    // 그리다 만 그대로다 — 남은 가이드를 이어 그리지 않는다.
    expect(record.stage).toBe('tracing')
    expect(record.traced?.trails.length).toBeGreaterThan(0)
  })

  it('색칠 중에 시계가 끝나도 그 시점의 채움까지 담긴다 (§8.1 S4 행)', () => {
    const { unmount } = mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)
    traceOne()
    fireEvent.click(screen.getByTestId('crayon-tin'))
    paintOne('dinosaur')

    unmount()

    const record = drawingsStore.getSnapshot()[0]!
    // 모서리를 톡 치지 않았으므로 종이는 아직 색칠 중이다 — 살아나지 않았다.
    expect(record.stage).toBe('colouring')
    expect(record.painted?.fills.length).toBeGreaterThan(0)
    // 세 겹이 함께다: S3에서 그은 것도 색칠 종이 안에 그대로 있다.
    expect(record.painted?.traced?.trails.length).toBeGreaterThan(0)
    expect(record.traced?.trails.length).toBeGreaterThan(0)
  })

  it('한 획도 긋지 않고 끝난 종이도 그대로 한 장이다 (§8.4 반례 검토)', () => {
    const { unmount } = mountFlow()
    confirm('dinosaur')
    tick(MAKING_MS)

    unmount()

    const records = drawingsStore.getSnapshot()
    expect(records).toHaveLength(1)
    // 빈 종이로 담긴다 — 세지 않는 쪽이 오히려 "이건 그림이 아니다"라는 판정이 된다.
    expect(records[0]!.traced?.trails).toEqual([])
  })
})

describe('PlayFlow — 자산은 언제나 registry를 거친다', () => {
  it('공룡 밖의 테마도 종이를 편다 (폴백이어도 무대가 선다)', () => {
    mountFlow()

    confirm('butterfly')
    tick(MAKING_MS)

    expect(
      screen.getByTestId(`tracing-guide-${tracingArtFor('butterfly').theme}`),
    ).toBeInTheDocument()
  })

  it('살아나는 방식은 테마가 정해 둔 프리셋이다 (계약 10항)', () => {
    mountFlow()
    confirm('fish')
    tick(MAKING_MS)

    fireEvent.click(screen.getByTestId('crayon-tin'))
    paintOne('fish')
    fireEvent.click(screen.getByTestId('paper-corner'))

    // 물고기는 헤엄친다 — 무대 배경이 그 판단을 그대로 보여준다 (§7.3).
    expect(screen.getByTestId('alive-backdrop')).toHaveAttribute('data-backdrop', 'water')
  })

  it('변주는 동작을 자체 지정한다 — 수영하는 공룡은 헤엄친다 (결정 025 / D-30)', () => {
    mountFlow()
    confirm('dinosaur', 'swim')
    tick(MAKING_MS)

    fireEvent.click(screen.getByTestId('crayon-tin'))
    paintOne('dinosaur')
    fireEvent.click(screen.getByTestId('paper-corner'))

    // 테마 기본(run)이 아니라 변주의 swim이 무대를 정한다.
    expect(screen.getByTestId('alive-backdrop')).toHaveAttribute('data-backdrop', 'water')
  })
})

describe('PlayFlow — 일시정지 (§8.2 / D-60)', () => {
  it('커버가 내려오면 1.2초 시계가 함께 멈춘다', () => {
    const { rerender } = mountFlow()
    confirm('dinosaur')

    rerender(
      <LocaleProvider>
        <PlayFlow paused />
      </LocaleProvider>,
    )
    tick(10 * MAKING_MS)

    expect(screen.getByTestId('making-scene')).toBeInTheDocument()
    expect(screen.queryByTestId(/^tracing-guide-/)).toBeNull()

    rerender(
      <LocaleProvider>
        <PlayFlow paused={false} />
      </LocaleProvider>,
    )
    tick(MAKING_MS)

    expect(screen.getByTestId(/^tracing-guide-/)).toBeInTheDocument()
  })

  it('무대 위에서 도는 것들도 함께 선다', () => {
    mountFlow(true)

    expect(screen.getByTestId('play-flow').className).toMatch(/play-paused/)
  })
})

describe('nextStage — 잘못된 전이는 조용한 no-op', () => {
  const subject: PlayStage = { kind: 'subject' }
  const making: PlayStage = { kind: 'making', theme: 'cat', variationKey: 'plain' }

  it('고르는 중에는 공개할 것이 없다', () => {
    expect(nextStage(subject, { kind: 'reveal' })).toBe(subject)
  })

  it('연출 중에는 색칠로 갈 길이 없다', () => {
    expect(
      nextStage(making, {
        kind: 'toPaint',
        traced: { art: tracingArtFor('cat'), trails: [], strokes: [] },
      }),
    ).toBe(making)
  })

  it('공개는 한 번뿐이다 — 같은 사건이 두 번 와도 무대는 움직이지 않는다', () => {
    const tracing = nextStage(making, { kind: 'reveal' })

    expect(tracing.kind).toBe('tracing')
    expect(nextStage(tracing, { kind: 'reveal' })).toBe(tracing)
  })

  it('확정은 고르는 판에서만 받는다', () => {
    expect(
      nextStage(making, { kind: 'confirm', theme: 'dog', variationKey: 'plain' }),
    ).toBe(making)
    expect(
      nextStage(subject, { kind: 'confirm', theme: 'dog', variationKey: 'plain' }),
    ).toEqual({ kind: 'making', theme: 'dog', variationKey: 'plain' })
  })
})
