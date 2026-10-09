import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SceneSurface, type HeroOpening } from '../SceneSurface'
import { crayonVar, type PadColour } from '@/lib/paint/palette'
import { sceneArtOf } from '@/lib/subjects/sceneArt'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * SR 긁기 표면 — 종이 위의 세 겹 (scene-reveal §3.1 · §4).
 *
 * ```
 *   ③ 덮개        짙은 잉크 한 겹. 아이가 긁으면 그 자리만 벗겨진다
 *   ② 장면 선화   같은 잉크의 선. 덮개 위에 인쇄되어 있어 긁혀도 남는다
 *   ① 색 층       아이가 긁을 때 쥔 색. 긁은 자리에 그 색이 깔린다
 * ```
 *
 * **덮개와 선화가 같은 잉크인 것이 이 설계의 핵심 장치다** (§3.1): 긁기 전에는 선이
 * 덮개 위에 같은 색으로 얹혀 있어 **구조적으로 보이지 않고**, 아이의 색이 깔린 자리에서만
 * 선으로 남아 드러난다. 미리보기를 규칙으로 막는 것이 아니라 물리로 막는다.
 */

const SCENE = sceneArtOf('dinosaur')!

function mount(
  props: {
    colour?: PadColour
    hero?: HeroOpening
    onSweep?: (
      from: { x: number; y: number },
      to: { x: number; y: number },
      radius: number,
    ) => void
  } = {},
) {
  const view = render(
    <SceneSurface
      colour={props.colour ?? 'red'}
      scene={SCENE}
      hero={props.hero ?? 'covered'}
      onSweep={props.onSweep}
    />,
  )

  const surface = screen.getByTestId('scene-surface')
  surface.getBoundingClientRect = () =>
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

  return { surface, view }
}

const at = (x: number, y: number) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: x,
  clientY: y,
})

const marks = () => Array.from(screen.getByTestId('scene-marks').querySelectorAll('path'))

/** 이 요소가 저 요소보다 뒤에 그려지는가 — SVG에서 뒤가 곧 위다. */
const above = (over: Element, under: Element) =>
  (under.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

describe('SceneSurface — 덮개 (§4.3)', () => {
  it('덮개 한 겹이 무대를 덮는다 — 선화와 같은 잉크로 (F3 · Q4)', () => {
    mount()

    const cover = screen.getByTestId('scene-cover')
    expect(cover.tagName.toLowerCase()).toBe('rect')
    expect(cover.getAttribute('fill')).toBe('var(--color-outline-ink)')
  })

  /** 덮개가 *종이 위에 덮인 한 겹*임을 물리로 알린다 — 벗겨질 물건으로 보여야 한다. */
  it('무대 안쪽에 종이 테두리를 남긴다 (F2)', () => {
    mount()

    const cover = screen.getByTestId('scene-cover')
    const inset = Number(cover.getAttribute('x'))

    expect(inset).toBeGreaterThanOrEqual(4)
    expect(inset).toBeLessThanOrEqual(6)
    expect(Number(cover.getAttribute('y'))).toBe(inset)
    expect(Number(cover.getAttribute('width'))).toBe(STAGE_VIEWBOX.width - 2 * inset)
    expect(Number(cover.getAttribute('height'))).toBe(STAGE_VIEWBOX.height - 2 * inset)
  })

  /**
   * 겹 순서가 이 화면의 전부다 (§3.1).
   *
   * 덮개 → 아이의 색 → 선화. 아이의 자국이 덮개 위에 얹히는 것이 "긁혔다"이고, 선이 그
   * 위에 남는 것이 "그림이 나왔다"이다.
   */
  it('덮개 위에 아이의 색, 그 위에 선화가 온다 (§3.1 세 겹)', () => {
    mount()

    const cover = screen.getByTestId('scene-cover')
    const colour = screen.getByTestId('scene-marks')
    const lines = screen.getByTestId('scene-lines')

    expect(above(colour, cover)).toBe(true)
    expect(above(lines, colour)).toBe(true)
  })

  it('덮개는 아이의 색으로 물들지 않는다 (F7)', () => {
    const { surface, view } = mount({ colour: 'blue' })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerUp(surface, at(200, 400))
    view.rerender(<SceneSurface colour="green" scene={SCENE} hero="covered" />)

    expect(screen.getByTestId('scene-cover').getAttribute('fill')).toBe(
      'var(--color-outline-ink)',
    )
  })
})

describe('SceneSurface — 한 획이 열고·깔고·드러낸다 (§4.2 · §4.4)', () => {
  it('지나간 자리에 쥔 색이 깔린다', () => {
    const { surface } = mount({ colour: 'blue' })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(400, 400))
    fireEvent.pointerUp(surface, at(400, 400))

    expect(marks()).toHaveLength(1)
    expect(marks()[0].getAttribute('d')).toBe('M 200 400 L 400 400')
    expect(marks()[0].getAttribute('stroke')).toBe(crayonVar('blue'))
  })

  it('탭도 짧은 긋기다 — 그 자리가 열린다 (§4.2 조작)', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, at(900, 500))
    fireEvent.pointerUp(surface, at(900, 500))

    expect(marks()).toHaveLength(1)
    expect(marks()[0].getAttribute('d')).toBe('M 900 500')
  })

  /** 덧긁기 — 이미 열린 자리를 다른 색으로 지나가면 색이 바뀐다. 되돌리기는 없다 (C4). */
  it('색을 바꿔 덧긁으면 위에 얹힌다 — 앞 자국은 그대로 남는다', () => {
    const { surface, view } = mount({ colour: 'red' })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerUp(surface, at(200, 400))

    view.rerender(<SceneSurface colour="green" scene={SCENE} hero="covered" />)
    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerUp(surface, at(200, 400))

    expect(marks().map((path) => path.getAttribute('data-colour'))).toEqual(['red', 'green'])
  })

  it('붓이 지나간 만큼을 집계에 알린다 (§5.1)', () => {
    const onSweep = vi.fn()
    const { surface } = mount({ onSweep })

    fireEvent.pointerDown(surface, at(200, 400))
    fireEvent.pointerMove(surface, at(400, 400))

    expect(onSweep).toHaveBeenLastCalledWith(
      { x: 200, y: 400 },
      { x: 400, y: 400 },
      expect.any(Number),
    )
  })
})

/**
 * 팜 리젝션 — 긁기도 칠하기와 같은 손이다 (`useBrushMarks` · `handPolicy`).
 *
 * 오너 관찰: 잡은 손이 캔버스 밖을 짚은 뒤부터 펜을 아무리 문질러도 안 칠해졌다.
 */
describe('SceneSurface — 팜 리젝션 (오너 실기기 관찰)', () => {
  const by = (x: number, y: number, pointerId: number, pointerType: string) => ({
    ...at(x, y),
    pointerId,
    pointerType,
  })

  it('긁던 펜의 끝을 못 들었어도 다음 펜 down은 새로 긁는다', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, by(200, 400, 1, 'pen'))
    fireEvent.pointerMove(surface, by(300, 400, 1, 'pen'))
    // pen 1의 up/cancel이 표면에 오지 않았다.

    fireEvent.pointerDown(surface, by(600, 400, 2, 'pen'))
    fireEvent.pointerMove(surface, by(700, 400, 2, 'pen'))

    expect(marks().map((path) => path.getAttribute('d'))).toEqual([
      'M 200 400 L 300 400',
      'M 600 400 L 700 400',
    ])
  })

  it('종이 밖을 쥔 손이 있어도 펜은 계속 긁는다', () => {
    const { surface } = mount()

    fireEvent.pointerDown(document.body, by(-40, 300, 7, 'touch'))

    fireEvent.pointerDown(surface, by(200, 400, 1, 'pen'))
    fireEvent.pointerMove(surface, by(300, 400, 1, 'pen'))
    fireEvent.pointerUp(surface, by(300, 400, 1, 'pen'))
    fireEvent.pointerDown(surface, by(600, 400, 2, 'pen'))
    fireEvent.pointerMove(surface, by(700, 400, 2, 'pen'))

    expect(marks()).toHaveLength(2)
  })

  it('펜 곁에 얹힌 손바닥은 아무것도 열지 않는다', () => {
    const { surface } = mount()

    fireEvent.pointerDown(surface, by(200, 400, 1, 'pen'))
    fireEvent.pointerDown(surface, by(1200, 800, 7, 'touch'))
    fireEvent.pointerMove(surface, by(1300, 850, 7, 'touch'))
    fireEvent.pointerMove(surface, by(300, 400, 1, 'pen'))

    expect(marks().map((path) => path.getAttribute('d'))).toEqual(['M 200 400 L 300 400'])
  })
})

describe('SceneSurface — 주인공 마무리 (§5.2)', () => {
  it('임계 전에는 열린 자리가 없다 — 저절로 벗겨지는 덮개는 없다', () => {
    mount({ hero: 'covered' })

    expect(screen.queryByTestId('scene-hero-finish')).toBeNull()
  })

  it('열리는 자리는 종이색이다 — 앱은 색을 칠하지 않는다', () => {
    mount({ hero: 'opening' })

    const finish = screen.getByTestId('scene-hero-finish')
    expect(finish.getAttribute('stroke')).toBe('var(--color-card)')
  })

  /** 삭아 들어가는 것은 연출이고, 다 열린 뒤에는 그냥 열려 있다 — 두 번 열리지 않는다. */
  it('삭아 드는 동안만 연출이 걸린다', () => {
    const { view } = mount({ hero: 'opening' })
    expect(screen.getByTestId('scene-hero-finish').getAttribute('class')).toMatch(
      /play-scene-finish/,
    )

    view.rerender(<SceneSurface colour="red" scene={SCENE} hero="open" />)
    expect(screen.getByTestId('scene-hero-finish').getAttribute('class') ?? '').not.toMatch(
      /play-scene-finish/,
    )
  })

  /** 열린 자리는 아이의 색 **아래**다 — 마무리가 아이가 칠한 것을 덮지 않는다. */
  it('열린 자리가 아이의 색을 덮지 않는다 (PRD 4.7)', () => {
    mount({ hero: 'open' })

    expect(above(screen.getByTestId('scene-marks'), screen.getByTestId('scene-hero-finish'))).toBe(
      true,
    )
  })
})
