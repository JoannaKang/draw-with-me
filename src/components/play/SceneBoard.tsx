'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import type { ScratchArtwork } from './FillingBoard'
import { PadRow } from './PadRow'
import { PlayStage } from './PlayStage'
import { SceneSurface, type HeroOpening } from './SceneSurface'
import { Sparkle } from './Sparkle'
import { SubjectName } from './SubjectName'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { createFillTally } from '@/lib/fill/coverage'
import { sceneFinishThreshold, sceneFinishWaitLeft, sceneWakeWaitLeft } from '@/lib/fill/reveal'
import { heroShapeOf } from '@/lib/scene/heroShape'
import { DEFAULT_PAD, type PadColour } from '@/lib/paint/palette'
import type { ScratchMark } from '@/lib/play/useBrushMarks'
import { subjectNameStem } from '@/lib/subjects/naming'
import type { SceneArt } from '@/lib/subjects/sceneArt'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'
import type { ThemeSlug } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * SR 긁기 — 한 화면, 세 국면 (scene-reveal §4 · §5 · §5.6).
 *
 * `covered`   덮인 종이. 아이가 긁으면 그 자리에 색이 깔리고 선화가 드러난다.
 *             화면은 아무 말도 하지 않는다 (§4.1 · §10.2)
 * `finishing` 임계에 닿았다. 주인공 위 잔여 덮개만 삭아 들고 — 배경은 한 조각도
 *             건드리지 않는다 — **긁기는 계속된다** (§5.2)
 * `revealed`  같은 종이·같은 패드. 이름표가 붙고, 손이 멈추면 주인공이 **스스로**
 *             깨어나 S5로 간다 (§5.4 · §5.5 개정 — 문 B안)
 *
 * **드러남 자체에는 임계가 없다** (§5.1). 오너 지시 1 그대로 긁는 자리는 긁는 순간
 * 드러나 있고, 임계가 정하는 것은 마무리·이름표·깨어남의 **리듬**뿐이다. 그래서 이 보드가
 * 하는 일은 표면이 이미 하고 있는 일을 재는 것이지 무엇을 보여 줄지 고르는 것이 아니다.
 *
 * **이 보드가 국면·활동 시계·연출을 소유한다** (`FillingBoard`와 같은 규율 · 결정 053).
 * 표면(`SceneSurface`)은 손을 읽고 자국을 들 뿐이고, 집계(`createFillTally`)와 임계
 * (`sceneFinishThreshold`)는 시계를 갖지 않는 순수 함수다. 시계는 여기 하나뿐이다.
 *
 * 없는 것들: 진행 표시(F6), 임계 노출, 재촉, 완료 조건, 되돌리기, 실패 상태 (§5.6).
 */

/** SR이 S5로 건네는 종이 한 장 — 획 필드는 채움 종이와 같은 모양이다 (§2.3). */
export type SceneArtwork = ScratchArtwork & {
  /** 이 종이의 장면 선화. 서랍에는 이름(`sceneSlug`)만 남는다 (§2.3). */
  readonly scene: SceneArt
}

/**
 * 긁은 종이인가 칠한 종이인가 — 종이 자신에게 묻는다.
 *
 * 흐름이 도안을 다시 조회해 모드를 되짚을 수도 있지만, 그러면 무대에 오른 그림과 그것을
 * 만든 종이가 서로 다른 근거를 갖게 된다. **종이가 자기 정체를 들고 다니는** 편이
 * 갈라질 자리가 없다.
 */
export const isSceneArtwork = (artwork: ScratchArtwork): artwork is SceneArtwork =>
  'scene' in artwork

/**
 * 마무리 연출 전체 (§5.6 — 삭아 듦 1.2 + 이름 0.3).
 *
 * 삭아 듦이 0.6초에서 **1.2초**로 길어졌다 (오너 실기기 관찰 1 · `--play-scene-finish-in`).
 * 0.6초는 긁는 아이 눈에 "갑자기"였다 — 열리는 자리가 스르르 넓어져야 아이가 이미 연
 * 자리가 자라는 것으로 읽힌다 (§5.2 "속도를 아이의 획보다 느리게").
 */
export const FINISH_MS = 1500

type Phase = 'covered' | 'finishing' | 'revealed'

/**
 * 마무리의 마지막 박자에 튀는 손그림 반짝이 (§5.2 반짝임 · 톤앤매너 §5 ⑥).
 *
 * 셋. **파티클 분출이 아니다** — 자리는 고정이고, 한 번 튀었다 사라진다 (PRD 4.7).
 * 도안이 닿지 않는 오른쪽 띠(250단위)에는 두지 않는다: 그 자리는 이름표의 것이다.
 */
const SPARKLES: readonly StagePoint[] = [
  { x: 470, y: 240 },
  { x: 1180, y: 170 },
  { x: 760, y: 850 },
]

export function SceneBoard({
  scene,
  theme,
  variationKey,
  initialColour = DEFAULT_PAD,
  paused = false,
  onArtwork,
  onComeAlive,
}: {
  /** 이 종이의 장면 — 덮개 아래에 있는 선화 한 장 (§6). */
  scene: SceneArt
  /** 이름표가 부를 주인공의 테마 (§5.4). */
  theme: ThemeSlug
  /** 주인공이 변주 카드라면 그 카드. 없으면 테마 이름이 이름표가 된다 (§5.4). */
  variationKey?: string | null
  /** 종이가 오는 동안(S2) 이미 집혀 있던 색 (§4.1 · C6). **처음 상태로만** 쓰인다. */
  initialColour?: PadColour
  /** 커버 아래에서는 무대가 멈춘다 — 연출도, 활동 시계도 (§9.4 계승). */
  paused?: boolean
  /** 지금 종이의 모습 — 자국이 늘어날 때마다, 그리고 국면이 바뀔 때마다 (§2.3). */
  onArtwork?: (artwork: SceneArtwork) => void
  /**
   * 다 드러난 주인공이 스스로 깨어났다 — 한 번만, 그 순간의 종이와 함께 (§5.5 개정).
   *
   * 문을 누르는 손이 아니라 **멈춘 손**이 부른다: `max(드러남 + 6초, 마지막 입력 + 8초)`.
   */
  onComeAlive?: (artwork: SceneArtwork) => void
}) {
  const { t } = useLocale()

  /** 처음부터 하나가 집혀 있다 — S2에서 집은 색, 아니면 첫 자리 (C1 · §4.5 1행). */
  const [picked, setPicked] = useState<PadColour>(initialColour)

  const [phase, setPhase] = useState<Phase>('covered')
  /** 임계를 넘었다 — 아직 마무리가 시작되지는 않았다 (§5.2 시작 시점의 한 박자). */
  const [armed, setArmed] = useState(false)

  /**
   * 종이 한 장에 집계 하나 — 기준 형상은 **주인공**이다 (§5.1).
   *
   * `inside`가 조건 C(주인공 안 열린 비율), `overall`이 조건 D(종이 전체)다. 격자도
   * 셈법도 채움 루프의 것 그대로이고(결정 053), 바뀐 것은 "안/밖"을 정하는 형상이
   * 실루엣에서 **장면이 놓은 자리의 주인공**으로 옮겨 간 것뿐이다.
   */
  const tally = useMemo(() => createFillTally(heroShapeOf(scene)), [scene])

  /**
   * 활동 시계 t — 첫 자국부터, 정지 중에는 멈춘다 (§5.1 · §9.4).
   *
   * ref인 이유는 이것이 **화면에 나타나지 않기** 때문이다: 남은 시간도, 흐른 시간도
   * 아이도 보호자도 보지 않는다 (F6). 벽시계는 핸들러·이펙트에서만 읽고 렌더에서는 한
   * 번도 읽지 않는다 (결정 034의 원칙 · `FillingBoard`와 같은 규칙).
   */
  const clock = useRef<{ started: boolean; elapsed: number; since: number | null }>({
    started: false,
    elapsed: 0,
    since: null,
  })

  const activeMs = () => {
    const { elapsed, since } = clock.current
    return since === null ? elapsed : elapsed + (Date.now() - since)
  }

  useEffect(() => {
    const running = clock.current
    if (!running.started) return

    if (paused) {
      if (running.since !== null) {
        running.elapsed += Date.now() - running.since
        running.since = null
      }
      return
    }
    if (running.since === null) running.since = Date.now()
  }, [paused])

  /**
   * 마지막 획이 지나간 시각 — **활동 시계 위의 값**이다 (§5.2 · §9.4).
   *
   * 벽시계가 아닌 이유는 일시정지다: 커버 아래에서 흐른 시간은 아이가 쉰 시간이 아니라
   * 손이 막혀 있던 시간이라, 커버를 걷자마자 주인공이 열리면 그것이야말로 "갑자기"다.
   */
  const lastStroke = useRef(0)

  /** 종이 위 자국 — 렌더에 쓰이지 않고 주인공이 깨어날 때 읽힌다 (SF와 같은 자리). */
  const marks = useRef<readonly ScratchMark[]>([])

  /**
   * 주인공이 다 드러난 시각 — 활동 시계 위의 값이다 (§5.5 개정). 아직이면 `null`.
   *
   * 렌더가 아니라 마무리 타이머가 끝나는 그 자리에서 적는다: 상태가 그려지기를 기다리면
   * 그 사이에 닿은 손이 "드러난 뒤의 손"으로 세어지지 않는다.
   */
  const revealedAt = useRef<number | null>(null)

  /**
   * 드러난 뒤 마지막으로 손이 닿은 시각 — 활동 시계 위의 값이다 (§5.5 개정).
   *
   * 드러나기 전의 손은 세지 않는다: 그 손이 미루는 것은 마무리(§5.2)이고, 드러난 주인공을
   * 지켜볼 시간은 그 뒤에 따로 6초가 있다.
   */
  const lastTouch = useRef<number | null>(null)

  /** 이 종이에서 이미 나갔는가 — 래치 하나 (§5.5 · 다른 화면의 문과 같은 처리). */
  const left = useRef(false)

  /** 보고 콜백은 ref로 든다 — 부모의 렌더 횟수가 이 보고의 박자가 되지 않게. */
  const hand = useRef(onArtwork)
  useEffect(() => {
    hand.current = onArtwork
  }, [onArtwork])

  /** 깨어남을 받는 콜백도 같다 — 타이머가 걸린 렌더의 콜백에 갇히지 않게. */
  const wake = useRef(onComeAlive)
  useEffect(() => {
    wake.current = onComeAlive
  }, [onComeAlive])

  /**
   * 긁개가 지나갔다 (§5.1).
   *
   * 여기가 임계를 보는 유일한 자리다: 집계는 자국이 늘어날 때만 자라므로, 자국이 없는
   * 종이에는 마무리가 오지 않는다 — 저절로 벗겨지는 덮개는 "내가 꺼냈다"를 거짓으로
   * 만든다 (§5.1 t의 정의).
   */
  const sweep = (from: StagePoint, to: StagePoint, radius: number) => {
    if (!clock.current.started) {
      clock.current.started = true
      if (!paused) clock.current.since = Date.now()
    }

    const progress = tally.extend(from, to, radius)

    /* 손이 지금 종이 위에 있다 — 조용한 손 시계는 여기서 0으로 돌아간다 (§5.2). */
    lastStroke.current = activeMs()

    /* 드러난 뒤의 손 — 깨어남을 그만큼 미룬다 (§5.5 개정). */
    if (revealedAt.current !== null) lastTouch.current = lastStroke.current

    if (phase !== 'covered' || armed) return

    /* 둘 중 먼저 닿는 쪽 (§5.1 OR) — 주인공을 지난 손도, 구석만 긁은 손도 닿는다. */
    const threshold = sceneFinishThreshold(activeMs())
    if (progress.inside >= threshold.inside || progress.overall >= threshold.overall) {
      setArmed(true)
    }
  }

  /**
   * 조용한 손 대기 — 임계에 닿았고, 마지막 획에서 손이 쉬었을 때 (§5.2 시작 시점 개정).
   *
   * 실기기에서 "임계 도달 또는 pointerup 중 이른 쪽"은 **한창 긁는 손을 끊었다**: 획과 획
   * 사이의 짧은 뗌마다 마무리가 열려, 아이 눈에는 자기가 긁지 않은 자리가 갑자기 하얘지는
   * 일이 됐다 (오너 관찰 1). 그래서 시작 조건이 하나로 바뀐다 — **손이 쉰 지 1.5초**.
   * 획이 이어지면 `sweep`이 시계를 되돌리므로 긁는 동안에는 절대 발동하지 않는다.
   *
   * 스스로 다시 거는 타이머인 이유도 같다: 자국마다 상태를 건드리면 한 획에 렌더가
   * 수십 번 돈다. 깨어난 시점에 시계를 한 번 읽고, 아직 이르면 남은 만큼 다시 잔다.
   */
  useEffect(() => {
    if (!armed || paused || phase !== 'covered') return

    let timer = 0
    const look = () => {
      const left = sceneFinishWaitLeft(activeMs() - lastStroke.current)
      if (left <= 0) {
        setPhase('finishing')
        return
      }
      timer = window.setTimeout(look, left)
    }

    look()
    return () => window.clearTimeout(timer)
  }, [armed, paused, phase])

  /** 연출 자신도 같은 규칙으로 멈춘다 — 재개하면 이어서 진행된다 (§9.4). */
  const showLeft = useRef(FINISH_MS)
  useEffect(() => {
    if (phase !== 'finishing' || paused) return

    const from = Date.now()
    const timer = window.setTimeout(() => {
      revealedAt.current = activeMs()
      setPhase('revealed')
    }, showLeft.current)

    return () => {
      window.clearTimeout(timer)
      showLeft.current = Math.max(0, showLeft.current - (Date.now() - from))
    }
  }, [phase, paused])

  const finishing = phase !== 'covered'

  /**
   * 지금 종이 한 장 (§2.3).
   *
   * 서랍이 받는 것과 문 밖으로 나가는 것이 **같은 한 장**이다 — 두 곳에서 다르게
   * 조립하면 무대에 오른 그림과 저장된 그림이 갈린다 (PRD 4.7).
   *
   * `silhouette`은 주인공 도안 그대로다: 획 레코드가 채움 종이와 완전히 같은 모양이
   * 되도록(§2.3 획 필드) 같은 자리에 같은 것을 담는다.
   */
  const paper = (made: readonly ScratchMark[], done: boolean): SceneArtwork => ({
    theme,
    variationKey: variationKey ?? null,
    silhouette: silhouetteArtOf(theme, variationKey),
    scene,
    marks: made,
    revealed: done,
  })

  /** 지금 국면 — 자국을 넘길 때 읽는 자리 (핸들러가 렌더 사이에 갇히지 않게). */
  const shown = useRef(false)

  /** 마무리도 갱신 시점이다 — 자국이 늘지 않아도 종이가 달라졌다 (§2.3). */
  useEffect(() => {
    shown.current = phase === 'revealed'
    if (phase === 'covered') return

    hand.current?.(paper(marks.current, shown.current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  /** 이름표가 읽을 줄기 — 주인공의 이름이다 (§5.4). */
  const stem = subjectNameStem(theme, variationKey)

  /**
   * 다 드러난 주인공이 스스로 깨어난다 (§5.5 개정 — 문 B안, 오너 승인 2026-10-13).
   *
   * 긁는 종이의 S5로 가는 길은 들린 모서리 하나였고, 실기기에서 아이는 그것이 문인 줄
   * 몰랐다 — 보호자가 대신 눌렀다. 길이 하나뿐인 관문은 그 길을 모르는 아이에게 막다른
   * 길이다 (§5.3). 그래서 문을 걷고, 시각을 S5 → 다음 종이(`useAutoNextPaper`)와 같은
   * 문법으로 정한다: `max(드러남 + 6초, 마지막 입력 + 8초)`. 손이 닿을 때마다 뒤로 밀리므로
   * **계속 긁는 아이에게서는 영원히 오지 않고**, 손이 멈춘 아이에게는 반드시 온다.
   *
   * 마무리 대기(§5.2)와 같은 수단이다 — 활동 시계 위의 값만 읽고, 깨어난 시점에 한 번
   * 재어 아직 이르면 남은 만큼 다시 잔다. 커버 아래에서는 시계가 서고 타이머도 걷힌다.
   * 탭으로 앞당기는 길은 없다.
   */
  useEffect(() => {
    if (phase !== 'revealed' || paused) return

    let timer = 0
    const look = () => {
      if (left.current) return

      const now = activeMs()
      const since = revealedAt.current ?? now
      const wait = sceneWakeWaitLeft(
        now - since,
        lastTouch.current === null ? null : now - lastTouch.current,
      )
      if (wait > 0) {
        timer = window.setTimeout(look, wait)
        return
      }

      left.current = true
      wake.current?.(paper(marks.current, true))
    }

    look()
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused])

  const opening: HeroOpening = phase === 'covered' ? 'covered' : phase === 'finishing' ? 'opening' : 'open'

  return (
    <div
      data-testid="scene-board"
      data-phase={phase}
      className={`flex min-h-0 w-full flex-1 flex-col ${paused ? 'play-paused' : ''}`}
    >
      <PlayStage tools={<PadRow picked={picked} onPick={setPicked} />}>
        <SceneSurface
          colour={picked}
          scene={scene}
          hero={opening}
          onSweep={sweep}
          onMarks={(made) => {
            marks.current = made
            hand.current?.(paper(made, shown.current))
          }}
        />

        {/* 연출은 손을 받지 않는다 (`play-stage-layer`) — 아이는 그 위에 계속 긁는다. */}
        {finishing ? <FinishSparkles /> : null}

        {finishing ? (
          <SubjectName
            arriving
            beat="finish"
            label={t(`${stem}.name`)}
            alt={t(`${stem}.nameAlt`)}
          />
        ) : null}

        {/*
          문이 없다 (§5.5 개정 — 문 B안). 종이 위에 뜬 것은 이름표 하나이고, 오른쪽 위도
          끝까지 긁힌다 (오너 실기기 관찰 2). 주인공은 손이 멈추면 스스로 깨어난다.
        */}
      </PlayStage>
    </div>
  )
}

/** 마무리의 마지막 박자, 손그림 반짝이 셋 (§5.2). */
function FinishSparkles() {
  return (
    <svg
      data-testid="scene-sparkles"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-stage-layer"
    >
      <g className="play-scene-sparkles">
        {SPARKLES.map((at, index) => (
          <Sparkle key={index} testId={`scene-sparkle-${index}`} at={at} className="" />
        ))}
      </g>
    </svg>
  )
}
