import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FINISH_MS, SceneBoard, type SceneArtwork } from '../SceneBoard'
import { SCENE_QUIET_MS, SCENE_WAKE_QUIET_MS, SCENE_WAKE_WATCH_MS } from '@/lib/fill/reveal'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'
import { sceneArtOf } from '@/lib/subjects/sceneArt'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * SR 긁기 — 한 화면, 세 국면 (scene-reveal §4 · §5 · §5.6).
 *
 * `covered`   아이가 덮인 종이를 긁는다. 화면은 아무 말도 하지 않는다
 * `finishing` 임계에 닿았다. 주인공 위 잔여 덮개만 삭고, **긁기는 계속된다**
 * `revealed`  같은 종이·같은 패드. 이름표가 붙고, 손이 멈추면 주인공이 스스로 깨어난다
 *
 * **드러남 자체에는 임계가 없다** (§5.1): 긁는 자리는 긁는 순간 드러나 있다. 임계가
 * 정하는 것은 마무리·이름표·깨어남의 리듬뿐이다.
 */

const SCENE = sceneArtOf('dinosaur')!

type BoardProps = {
  paused?: boolean
  onArtwork?: (artwork: SceneArtwork) => void
  onComeAlive?: (artwork: SceneArtwork) => void
}

function board(props: BoardProps = {}) {
  return (
    <LocaleProvider>
      <SceneBoard
        scene={SCENE}
        theme={SCENE.theme}
        variationKey={SCENE.variationKey}
        paused={props.paused}
        onArtwork={props.onArtwork}
        onComeAlive={props.onComeAlive}
      />
    </LocaleProvider>
  )
}

function mount(props: BoardProps = {}) {
  const view = render(board(props))

  measure()
  return view
}

/** 무대 한 변이 viewBox 한 칸 — jsdom에는 레이아웃이 없다. */
function measure() {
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

  return surface
}

const at = (x: number, y: number) => ({
  pointerId: 1,
  pointerType: 'pen',
  buttons: 1,
  isPrimary: true,
  clientX: x,
  clientY: y,
})

/** 종이를 가로지르는 한 줄 — 한 줄이 종이의 16%쯤을 긁는다. */
function band(y: number) {
  const surface = measure()
  fireEvent.pointerDown(surface, at(0, y))
  fireEvent.pointerMove(surface, at(STAGE_VIEWBOX.width, y))
  fireEvent.pointerUp(surface, at(STAGE_VIEWBOX.width, y))
}

const phase = () => screen.getByTestId('scene-board').getAttribute('data-phase')
const marks = () => screen.getByTestId('scene-marks').querySelectorAll('path')

function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

/** 세 줄이면 D(종이 전체 35%)를 넘는다 — 그리고 손이 쉬면 마무리가 시작된다 (§5.1 · §5.2). */
function scratchUntilFinished() {
  band(150)
  band(500)
  band(850)
  tick(SCENE_QUIET_MS)
  tick(FINISH_MS)
}

beforeEach(() => {
  vi.useFakeTimers()
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SceneBoard — 덮인 종이 (§5.6 covered)', () => {
  it('덮인 채로 시작한다 — 화면은 아무 말도 하지 않는다', () => {
    mount()

    expect(phase()).toBe('covered')
    expect(screen.getByTestId('scene-cover')).toBeInTheDocument()
    expect(screen.queryByTestId('scratch-name')).toBeNull()
    expect(screen.queryByTestId('paper-corner')).toBeNull()
    expect(screen.queryByTestId('scene-hero-finish')).toBeNull()
  })

  it('색 패드 여섯이 종이와 함께 서 있다 — 첫 자리가 집힌 채로 (C1)', () => {
    mount()

    expect(screen.getByTestId('pad-row').querySelectorAll('button')).toHaveLength(6)
    expect(screen.getByTestId('pad-red')).toHaveAttribute('aria-pressed', 'true')
  })

  it('긁으면 그 자리에 색이 깔린다 — 국면은 그대로다', () => {
    mount()

    band(500)

    expect(marks()).toHaveLength(1)
    expect(phase()).toBe('covered')
  })

  /** 한 획도 긁지 않은 종이에는 마무리가 오지 않는다 — 저절로 벗겨지는 덮개는 없다. */
  it('아무것도 안 하면 아무 일도 없다 (§5.1 t의 정의)', () => {
    mount()

    tick(10 * 60_000)

    expect(phase()).toBe('covered')
    expect(screen.queryByTestId('paper-corner')).toBeNull()
  })

  it('톡 한 번으로는 마무리가 오지 않는다 (§5.1 임계)', () => {
    mount()

    const surface = measure()
    fireEvent.pointerDown(surface, at(950, 500))
    fireEvent.pointerUp(surface, at(950, 500))
    tick(SCENE_QUIET_MS + FINISH_MS)

    expect(phase()).toBe('covered')
  })
})

/**
 * 조용한 손 대기 (§5.2 시작 시점 — 오너 실기기 관찰 1).
 *
 * "펜으로 칠하다 보면 갑자기 메인 물체 안에 하얀 여백이 생긴다." 임계에 닿은 뒤 획과 획
 * 사이의 짧은 뗌마다 마무리가 열려, 한창 긁는 손이 끊긴 것이다. **긁는 동안에는 절대
 * 발동하지 않는다.**
 */
describe('SceneBoard — 긁는 손을 끊지 않는다 (§5.2)', () => {
  it('임계를 넘겨도 손이 이어지는 동안에는 마무리가 오지 않는다', () => {
    mount()

    band(150)
    band(500)
    band(850)
    expect(phase()).toBe('covered')

    /* 획과 획 사이의 한 박자 — 아이는 계속 긁고 있다. */
    for (const y of [300, 650, 200, 750, 450]) {
      tick(SCENE_QUIET_MS - 300)
      band(y)
      expect(phase()).toBe('covered')
    }

    expect(marks()).toHaveLength(8)
  })

  it('손이 쉬면 그때 열린다', () => {
    mount()

    band(150)
    band(500)
    band(850)

    tick(SCENE_QUIET_MS - 1)
    expect(phase()).toBe('covered')

    tick(1)
    expect(phase()).toBe('finishing')
    expect(screen.getByTestId('scene-hero-finish')).toBeInTheDocument()
  })

  /** 커버 아래에서 흐른 시간은 쉰 시간이 아니다 — 아이의 손은 막혀 있었다 (§9.4). */
  it('일시정지 중에는 쉼이 쌓이지 않는다', () => {
    const view = render(
      <LocaleProvider>
        <SceneBoard scene={SCENE} theme={SCENE.theme} variationKey={SCENE.variationKey} paused />
      </LocaleProvider>,
    )
    measure()

    band(150)
    band(500)
    band(850)
    tick(SCENE_QUIET_MS * 4)

    expect(phase()).toBe('covered')
    view.unmount()
  })
})

describe('SceneBoard — 주인공 마무리 (§5.2 · §5.4)', () => {
  it('임계에 닿고 손이 쉬면 주인공 안이 열린다', () => {
    mount()

    band(150)
    band(500)
    band(850)
    tick(SCENE_QUIET_MS)

    expect(phase()).toBe('finishing')
    expect(screen.getByTestId('scene-hero-finish')).toBeInTheDocument()
  })

  it('마무리가 끝나면 이름표가 붙는다 (§5.4)', () => {
    mount()

    scratchUntilFinished()

    expect(phase()).toBe('revealed')
    /* 주인공의 이름만 부른다 — 배경 요소의 이름은 화면이 부르지 않는다 (§5.4). */
    expect(screen.getByTestId('scratch-name')).toHaveTextContent(
      '브라키오사우루스 · Brachiosaurus',
    )
  })

  /** 연출이 입력을 막지 않는다 (§4.5 8행 · 결정 012). */
  it('마무리 중에도 계속 긁힌다', () => {
    mount()

    band(150)
    band(500)
    band(850)
    tick(SCENE_QUIET_MS)
    expect(phase()).toBe('finishing')

    band(300)

    expect(marks()).toHaveLength(4)
  })

  it('마무리는 한 번뿐이다 (§5.2 횟수)', () => {
    mount()
    scratchUntilFinished()

    band(300)
    tick(SCENE_QUIET_MS + FINISH_MS)

    expect(phase()).toBe('revealed')
  })

  /** 커버 아래에서는 무대 위에서 도는 것이 전부 선다 (§9.4 계승). */
  it('일시정지 중에는 마무리 연출이 흐르지 않는다', () => {
    const view = render(
      <LocaleProvider>
        <SceneBoard scene={SCENE} theme={SCENE.theme} variationKey={SCENE.variationKey} />
      </LocaleProvider>,
    )
    measure()

    band(150)
    band(500)
    band(850)
    tick(SCENE_QUIET_MS)
    expect(phase()).toBe('finishing')

    view.rerender(
      <LocaleProvider>
        <SceneBoard scene={SCENE} theme={SCENE.theme} variationKey={SCENE.variationKey} paused />
      </LocaleProvider>,
    )
    tick(FINISH_MS)

    /* 연출이 정지 중에 끝나 버리면, 커버를 걷은 아이 앞에 이미 끝난 사건이 있다. */
    expect(phase()).toBe('finishing')
    expect(screen.getByTestId('scene-board').className).toMatch(/play-paused/)
    view.unmount()
  })
})

describe('SceneBoard — 지금 종이를 알린다 (§2.3)', () => {
  it('자국이 늘 때마다 지금 종이를 알린다', () => {
    const onArtwork = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onArtwork })

    band(500)

    const paper = onArtwork.mock.calls.at(-1)![0]
    expect(paper.marks).toHaveLength(1)
    expect(paper.scene).toBe(SCENE)
    expect(paper.revealed).toBe(false)
  })
})

/**
 * 다 드러난 주인공이 스스로 깨어난다 (scene-reveal §5.5 개정 · 문 B안, 오너 승인 2026-10-13).
 *
 * 실기기에서 아이는 들린 모서리가 문인 줄 몰랐고 보호자가 대신 눌렀다 — 문이 S5로 가는
 * 유일한 길이라 그 길을 모르는 아이에게는 막다른 관문이었다(§5.3). 이제 긁는 종이에는 문이
 * 없고, 깨어나는 시각은 `max(드러남 + 6초, 마지막 입력 + 8초)`다. 마지막 입력은 **드러난
 * 뒤** 무대에 닿은 손이다 — 아이가 계속 긁는 동안에는 절대 넘어가지 않는다.
 */
describe('SceneBoard — 다 드러난 주인공이 스스로 깨어난다 (§5.5 개정)', () => {
  it('긁는 종이에는 문이 없다 — 모서리도, 「움직여 봐!」도', () => {
    mount()
    scratchUntilFinished()

    expect(phase()).toBe('revealed')
    expect(screen.queryByTestId('paper-corner')).toBeNull()
    expect(screen.queryByTestId('paper-corner-label')).toBeNull()
    expect(screen.queryByText('움직여 봐!')).toBeNull()
  })

  it('손이 없으면 드러난 지 6초에 깨어난다 — 그 순간의 종이와 함께', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })
    scratchUntilFinished()

    tick(SCENE_WAKE_WATCH_MS - 1)
    expect(onComeAlive).not.toHaveBeenCalled()

    tick(1)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
    const paper = onComeAlive.mock.calls[0]![0]
    expect(paper.marks).toHaveLength(3)
    expect(paper.scene).toBe(SCENE)
    expect(paper.revealed).toBe(true)
    /* 획 레코드는 채움 종이와 같은 모양이다 (§2.3) — 주인공 형상이 함께 간다. */
    expect(paper.silhouette.theme).toBe('dinosaur')
  })

  it('드러난 지 5초에 한 번 더 긁으면 그 손에서 8초를 더 기다린다', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })
    scratchUntilFinished()

    tick(5_000)
    band(300)

    tick(SCENE_WAKE_QUIET_MS - 1)
    expect(onComeAlive).not.toHaveBeenCalled()

    tick(1)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
    /* 드러난 뒤에 긁은 자국도 함께 간다. */
    expect(onComeAlive.mock.calls[0]![0].marks).toHaveLength(4)
  })

  it('계속 긁는 아이에게서는 깨어나지 않는다 — 손이 멈춘 뒤에만', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })
    scratchUntilFinished()

    /* 첫 손은 지켜보는 6초 안에 온다 — 그 뒤로는 손과 손 사이가 6초보다 길어도 된다. */
    tick(SCENE_WAKE_WATCH_MS - 500)
    band(700)
    expect(onComeAlive).not.toHaveBeenCalled()

    for (const y of [300, 650, 200, 750, 450, 120]) {
      tick(SCENE_WAKE_QUIET_MS - 500)
      band(y)
      expect(onComeAlive).not.toHaveBeenCalled()
    }

    tick(SCENE_WAKE_QUIET_MS - 1)
    expect(onComeAlive).not.toHaveBeenCalled()

    tick(1)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  it('톡 한 번도 손이다 — 움직이지 않은 탭도 시계를 되감는다', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })
    scratchUntilFinished()

    tick(4_000)
    const surface = measure()
    fireEvent.pointerDown(surface, at(950, 500))
    fireEvent.pointerUp(surface, at(950, 500))

    tick(SCENE_WAKE_QUIET_MS - 1)
    expect(onComeAlive).not.toHaveBeenCalled()

    tick(1)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  /**
   * 마지막 입력은 **드러난 뒤의** 손이다. 마무리가 삭아 드는 동안 긁은 손은 드러남 + 6초를
   * 미루지 않는다 — 그 손은 이미 멈춰 있고, 드러난 주인공을 지켜볼 6초가 따로 있다.
   */
  it('마무리 중에 긁은 손은 시계를 미루지 않는다 — 드러난 뒤의 손만 센다', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })

    band(150)
    band(500)
    band(850)
    tick(SCENE_QUIET_MS)
    expect(phase()).toBe('finishing')

    tick(FINISH_MS - 100)
    band(300)
    tick(100)
    expect(phase()).toBe('revealed')

    tick(SCENE_WAKE_WATCH_MS - 1)
    expect(onComeAlive).not.toHaveBeenCalled()

    tick(1)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  /** 커버 아래에서 흐른 시간은 지켜본 시간이 아니다 — 시계가 선다 (§9.4). */
  it('일시정지 중에는 시계가 멈추고, 걷으면 남은 시간부터 간다', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    const view = mount({ onComeAlive })
    scratchUntilFinished()

    tick(4_000)
    view.rerender(board({ onComeAlive, paused: true }))
    tick(10 * 60_000)
    expect(onComeAlive).not.toHaveBeenCalled()

    view.rerender(board({ onComeAlive }))
    tick(SCENE_WAKE_WATCH_MS - 4_000 - 1)
    expect(onComeAlive).not.toHaveBeenCalled()

    tick(1)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  it('일시정지는 조용한 시계도 세운다 — 손 + 8초는 활동 시간이다', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    const view = mount({ onComeAlive })
    scratchUntilFinished()

    tick(5_000)
    band(300)
    tick(3_000)

    view.rerender(board({ onComeAlive, paused: true }))
    tick(10 * 60_000)
    expect(onComeAlive).not.toHaveBeenCalled()

    view.rerender(board({ onComeAlive }))
    tick(SCENE_WAKE_QUIET_MS - 3_000 - 1)
    expect(onComeAlive).not.toHaveBeenCalled()

    tick(1)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  /** 막다른 길 없음 (§5.3) — 드러난 종이는 아무것도 하지 않아도 반드시 S5에 닿는다. */
  it('드러난 종이는 손이 없어도 반드시 깨어난다 — 그리고 한 번뿐이다', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })
    scratchUntilFinished()

    tick(10 * 60_000)
    expect(onComeAlive).toHaveBeenCalledTimes(1)

    /* 깨어난 뒤의 손과 시간은 다시 깨우지 않는다 — 래치 하나. */
    band(300)
    tick(10 * 60_000)
    expect(onComeAlive).toHaveBeenCalledTimes(1)
  })

  it('드러나기 전에는 깨어나지 않는다 — 덮인 종이도, 삭아 드는 종이도', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })

    band(500)
    tick(10 * 60_000)
    expect(onComeAlive).not.toHaveBeenCalled()
  })
})

/**
 * 종이 위에 뜬 것들과 긁는 손 (§5.5 · 오너 실기기 관찰 2).
 *
 * "오른쪽 위, 누르면 움직이게 만드는 영역은 긁히지 않는 것 같다." **긁을 수 없는 자리는
 * 종이에 없다** (§5.3). 문이 걷힌 지금(§5.5 개정) 종이 위에 뜬 것은 이름표 하나다.
 */
describe('SceneBoard — 이름표 아래에서도 종이가 긁힌다 (§5.5)', () => {
  it('덮인 종이 위에는 뜬 것이 하나도 없다 — 오른쪽 위 구석까지 종이다', () => {
    mount()

    band(150)

    expect(screen.queryByTestId('paper-corner')).toBeNull()
    expect(screen.queryByTestId('paper-corner-label')).toBeNull()
    expect(screen.queryByTestId('scratch-name')).toBeNull()
  })

  it('마무리 뒤에도 계속 긁힌다 — 국면은 그대로다', () => {
    const onComeAlive = vi.fn<(artwork: SceneArtwork) => void>()
    mount({ onComeAlive })
    scratchUntilFinished()

    band(120)

    expect(marks()).toHaveLength(4)
    expect(phase()).toBe('revealed')
    expect(onComeAlive).not.toHaveBeenCalled()
  })

  it('이름표는 손을 받지 않는다 — 종이의 글자다', () => {
    mount()
    scratchUntilFinished()

    /* 이름표는 종이의 글자다 (`play-scratch-name`이 손을 받지 않는다). */
    expect(screen.getByTestId('scratch-name').tagName).toBe('P')
  })
})
