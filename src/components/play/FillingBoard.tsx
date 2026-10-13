'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import { FillingSurface, type ScratchMark } from './FillingSurface'
import { PadRow } from './PadRow'
import { CornerLabel, PaperCorner } from './PaperDoor'
import { PlayStage } from './PlayStage'
import { Sparkle } from './Sparkle'
import { SubjectName } from './SubjectName'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { createFillTally, type FillProgress } from '@/lib/fill/coverage'
import { revealThreshold } from '@/lib/fill/reveal'
import { DEFAULT_PAD, type PadColour } from '@/lib/paint/palette'
import { subjectNameStem } from '@/lib/subjects/naming'
import {
  IDENTITY_WIDTH,
  OUTLINE_WIDTH,
  type SilhouetteArt,
} from '@/lib/subjects/silhouette'
import type { ThemeSlug } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * SF 칠하기 — 한 화면, 세 국면 (scratch-loop §5.1 · §6.7).
 *
 * `blank` 아이가 빈 종이를 마음껏 채운다. 화면에는 종이와 색뿐이고, 얼마나 칠했는지를
 *        비추는 것은 어디에도 없다 (§5.5 · §6.1 마지막 항).
 * `revealing` 채움이 임계에 닿았다. 윤곽이 스스로 그어지고, 실루엣 밖의 색이 한 겹
 *        가라앉고, 이름표가 붙는다 — 1.5초 안에, **입력을 막지 않고** (§6.3 · §3.3).
 * `revealed` 같은 종이·같은 패드. 계속 칠할 수 있고, 종이 오른쪽 위 모서리가 들려 있다
 *        (§6.5 · §6.6). 두 번째 공개는 없다.
 *
 * **이 보드가 국면·활동 시계·연출을 소유한다** (결정 053). 표면(`FillingSurface`)은 손을
 * 읽고 자국을 들 뿐 언제 무엇이 드러나는지 알지 못하고, 집계(`createFillTally`)와 임계
 * (`revealThreshold`)는 시계를 갖지 않는 순수 함수다. 시계는 여기 하나뿐이다.
 *
 * 없는 것들: 진행 표시, 임계 노출, 재촉, 완료 조건, 되돌리기. `blank`에서 나가는 길은
 * 하나(공개)이고 그것은 반드시 온다 (§6.2 — 임계가 시간과 함께 내려온다).
 */

/** 공개가 화면에 남기는 것 — S5로 건너가는 종이 한 장 (§11.1 · 결정 053). */
export type ScratchArtwork = {
  readonly theme: ThemeSlug
  readonly variationKey: string | null
  /** 겹 ② 소재. 실루엣과 윤곽은 자산 객체 통째로 간다 — 다시 조회하지 않는다. */
  readonly silhouette: SilhouetteArt
  /** 겹 ① 아이의 채움 전부. 안팎을 구분해 담지 않는다 (§11.1). */
  readonly marks: readonly ScratchMark[]
  /** 공개까지 갔는가. 갤러리는 구분하되 판정하지 않는다 (§11.2). */
  readonly revealed: boolean
}

/**
 * 임계에 닿고 나서 종이가 바뀌기까지 — pointerup 또는 이 시간 중 이른 쪽 (§6.3 시작 시점).
 *
 * 한 박자 기다리는 이유는 하나다: **손 밑에서 종이가 바뀌지 않게.**
 */
export const REVEAL_HOLD_MS = 1500

/** 공개 연출 전체 (§6.3 — 숨 0.2 + 윤곽 0.6 + 물러남 0.4 + 이름 0.3). */
export const REVEAL_MS = 1500

/**
 * 모서리가 한 단 더 들리는 자리 — 실루엣 안이 대부분 칠해진 순간 (§6.6 강조).
 *
 * 그뿐이다. 자동 전이도, 진행 표시도, 몇 %가 남았다는 말도 없다. 실기기 튜닝 항목.
 */
const CORNER_LIFT_AT = 0.85

type Phase = 'blank' | 'revealing' | 'revealed'

/**
 * 공개의 마지막 박자에 튀는 손그림 반짝이 (§6.3 반짝임 · 톤앤매너 §5 ⑥).
 *
 * 넷. **파티클 분출이 아니다** — 자리는 고정이고, 한 번 튀었다 사라진다 (PRD 4.7).
 * 도안이 닿지 않는 오른쪽 띠(250단위)에는 두지 않는다: 그 자리는 이름표의 것이다.
 */
const SPARKLES: readonly StagePoint[] = [
  { x: 470, y: 240 },
  { x: 1180, y: 170 },
  { x: 1460, y: 660 },
  { x: 760, y: 850 },
]

export function FillingBoard({
  silhouette,
  theme,
  variationKey,
  initialColour = DEFAULT_PAD,
  paused = false,
  onProgress,
  onArtwork,
  onComeAlive,
}: {
  /** 이 종이의 소재 — 오려낼 형상과 공개 때 그어질 윤곽 (§10.1 ①·②). */
  silhouette: SilhouetteArt
  /** 이름표가 부를 이름의 테마 (§6.4). */
  theme: ThemeSlug
  /** 변주 카드에서 온 종이라면 그 카드. 없으면 테마 이름이 이름표가 된다 (§6.4). */
  variationKey?: string | null
  /**
   * 종이가 내려오는 동안(S2) 이미 집혀 있던 색 (§4.1 · §4.4 `arriving` 행 · D-64).
   *
   * **처음 상태로만** 쓰인다. 그 뒤로 어느 패드가 집혀 있는지는 이 종이의 일이고, 밖에서
   * 다시 정해 주지 않는다 — 아이가 칠하는 중에 손안의 색이 저 혼자 바뀌면 그것이 §5.5의
   * 즉각 피드백을 거짓말로 만든다. 없으면 첫 자리(빨강)다 (§5.3 기본 선택 · D-54).
   */
  initialColour?: PadColour
  /** 커버 아래에서는 무대가 멈춘다 — 연출도, 활동 시계도 (§9.4 · 결정 034 / D-60). */
  paused?: boolean
  /**
   * 채움이 어디까지 왔는가 — 자국이 늘어날 때마다 (§6.1).
   *
   * 아이도 보호자도 이 수를 보지 않는다. 공개는 이 보드가 스스로 정하므로, 이 콜백은
   * 이제 밖에서 들여다보는 창일 뿐이다.
   */
  onProgress?: (progress: FillProgress) => void
  /**
   * 지금 종이의 모습 — 자국이 늘어날 때마다, 그리고 국면이 바뀔 때마다 (§11.2 갱신 시점).
   *
   * "언제 멈춰도 그 시점까지가 완성작"(PRD 4.2)이 성립하려면 서랍이 이 종이를 계속
   * 보고 있어야 한다. 나가는 문(`onComeAlive`)과 나눠 둔 이유는 S3의 `onArtwork`와
   * 같다 — 종이를 넘기는 신호와 종이의 모습은 다른 사건이다.
   */
  onArtwork?: (artwork: ScratchArtwork) => void
  /** 들린 모서리를 톡 쳤다 — 한 번만, 그 순간의 종이와 함께 (§6.6 · §11.1). */
  onComeAlive?: (artwork: ScratchArtwork) => void
}) {
  const { t } = useLocale()

  /** 처음부터 하나가 집혀 있다 — S2에서 집은 색, 아니면 첫 자리 (§5.3 · §5.6 1행). */
  const [picked, setPicked] = useState<PadColour>(initialColour)

  const [phase, setPhase] = useState<Phase>('blank')
  /** 임계를 넘었다 — 아직 공개가 시작되지는 않았다 (§6.3 시작 시점의 한 박자). */
  const [armed, setArmed] = useState(false)
  /** 실루엣 안이 대부분 찼는가 (§6.6 강조). 화면에 나오는 것은 모서리 한 단뿐이다. */
  const [wideOpen, setWideOpen] = useState(false)

  /** 종이 한 장에 집계 하나. 렌더에 쓰이지 않으므로 상태가 아니다. */
  const tally = useMemo(() => createFillTally(silhouette.silhouette), [silhouette])

  /**
   * 활동 시계 t — 첫 자국부터, 정지 중에는 멈춘다 (§6.1 · §9.4).
   *
   * ref인 이유는 이것이 **화면에 나타나지 않기** 때문이다: 남은 시간도, 흐른 시간도
   * 아이도 보호자도 보지 않는다 (§6.1 마지막 항). 벽시계는 핸들러·이펙트에서만 읽고
   * 렌더에서는 한 번도 읽지 않는다 — `MakingScene`의 남은 시간과 같은 규칙(결정 034).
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

  /** 종이 위 자국 — 렌더에 쓰이지 않고 문을 나갈 때 읽힌다 (S4의 `marks`와 같은 자리). */
  const marks = useRef<readonly ScratchMark[]>([])

  /** 이 종이에서 이미 나갔는가 — 래치 하나 (§6.6 · S4와 같은 처리). */
  const left = useRef(false)

  /** 보고 콜백은 ref로 든다 — 부모의 렌더 횟수가 이 보고의 박자가 되지 않게. */
  const report = useRef(onProgress)
  useEffect(() => {
    report.current = onProgress
  }, [onProgress])

  const hand = useRef(onArtwork)
  useEffect(() => {
    hand.current = onArtwork
  }, [onArtwork])

  /**
   * 붓이 지나갔다 (§6.1).
   *
   * 여기가 임계를 보는 유일한 자리다: 집계는 자국이 늘어날 때만 자라므로, 자국이 없는
   * 종이에는 공개가 오지 않는다 — 빈 종이가 저절로 그림이 되면 "아이의 색이 그림이
   * 된다"가 거짓이 된다 (§6.1 t의 정의).
   */
  const sweep = (from: StagePoint, to: StagePoint, radius: number) => {
    if (!clock.current.started) {
      clock.current.started = true
      if (!paused) clock.current.since = Date.now()
    }

    const progress = tally.extend(from, to, radius)
    report.current?.(progress)

    if (progress.inside >= CORNER_LIFT_AT) setWideOpen(true)

    if (phase !== 'blank' || armed) return

    const threshold = revealThreshold(activeMs())
    if (progress.inside >= threshold.inside || progress.overall >= threshold.overall) {
      setArmed(true)
    }
  }

  /**
   * 손이 종이에서 떨어졌다 (§6.3 시작 시점).
   *
   * 무장 중이었다면 여기서 공개가 시작된다. 도구 띠에서 손을 뗀 경우도 같다 — 그때는
   * 손 밑에 종이가 없으니 기다릴 이유가 더더욱 없다.
   */
  const lift = () => {
    if (armed && phase === 'blank') setPhase('revealing')
  }

  /**
   * 무장에서 공개까지의 한 박자 (§6.3 · §9.4).
   *
   * 정지가 걸리면 타이머를 걷어 내면서 흘러간 만큼을 빼고, 재개하면 남은 만큼으로 다시
   * 건다 — `MakingScene`이 1.2초를 다루던 방식 그대로다. 정지 중에 공개가 시작되면
   * 커버를 걷은 보호자 앞에 아이가 보지 못한 사건이 이미 끝나 있다.
   */
  const holdLeft = useRef(REVEAL_HOLD_MS)
  useEffect(() => {
    if (!armed || paused || phase !== 'blank') return

    const from = Date.now()
    const timer = window.setTimeout(() => setPhase('revealing'), holdLeft.current)

    return () => {
      window.clearTimeout(timer)
      holdLeft.current = Math.max(0, holdLeft.current - (Date.now() - from))
    }
  }, [armed, paused, phase])

  /** 연출 자신도 같은 규칙으로 멈춘다 — 재개하면 이어서 진행된다 (§9.4). */
  const showLeft = useRef(REVEAL_MS)
  useEffect(() => {
    if (phase !== 'revealing' || paused) return

    const from = Date.now()
    const timer = window.setTimeout(() => setPhase('revealed'), showLeft.current)

    return () => {
      window.clearTimeout(timer)
      showLeft.current = Math.max(0, showLeft.current - (Date.now() - from))
    }
  }, [phase, paused])

  const revealed = phase === 'revealed'
  const showing = phase !== 'blank'

  /**
   * 지금 종이 한 장 (§11.1 두 겹).
   *
   * 서랍이 받는 것과 문 밖으로 나가는 것이 **같은 한 장**이다 — 두 곳에서 다르게
   * 조립하면 무대에 오른 그림과 저장된 그림이 갈린다 (PRD 4.7).
   */
  const paper = (made: readonly ScratchMark[], done: boolean): ScratchArtwork => ({
    theme,
    variationKey: variationKey ?? null,
    silhouette,
    marks: made,
    revealed: done,
  })

  /** 지금 국면 — 자국을 넘길 때 읽는 자리 (핸들러가 렌더 사이에 갇히지 않게). */
  const shown = useRef(false)

  /** 공개도 갱신 시점이다 (§11.2) — 자국이 늘지 않아도 종이가 달라졌다. */
  useEffect(() => {
    shown.current = phase === 'revealed'
    if (phase === 'blank') return

    hand.current?.(paper(marks.current, shown.current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  /** 이름표가 읽을 줄기 — 변주가 있으면 변주 이름, 없으면 테마 이름 (§6.4). */
  const stem = subjectNameStem(theme, variationKey)

  const comeAlive = () => {
    if (left.current) return
    left.current = true
    onComeAlive?.(paper(marks.current, revealed))
  }

  return (
    <div
      data-testid="filling-board"
      data-phase={phase}
      className={`flex min-h-0 w-full flex-1 flex-col ${paused ? 'play-paused' : ''}`}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      <PlayStage tools={<PadRow picked={picked} onPick={setPicked} />}>
        {/*
          자국의 원본은 표면 하나가 든다 (결정 053). 오려냄은 그 원본을 두 번 그리는
          일이고, 좌표는 하나도 잘리지 않는다 (§6.3 "오려낸다는 시각적 은유이지 절단이
          아니다").
        */}
        <FillingSurface
          colour={picked}
          cutout={showing ? silhouette.silhouette : null}
          onSweep={sweep}
          onMarks={(made) => {
            marks.current = made
            hand.current?.(paper(made, shown.current))
          }}
        />

        {/* 연출은 손을 받지 않는다 (`play-stage-layer`) — 아이는 그 위에 계속 그린다. */}
        {showing ? <RevealLayer art={silhouette} /> : null}

        {showing ? (
          <SubjectName arriving label={t(`${stem}.name`)} alt={t(`${stem}.nameAlt`)} />
        ) : null}

        {/* 문은 공개 직후에 생긴다 — 그전에는 색 뭉치가 살아 움직일 뿐이다 (§6.6). */}
        {revealed ? (
          <>
            <PaperCorner lifted={wideOpen} onTap={comeAlive} label={t('paint.comeAlive')} />
            <CornerLabel onTap={comeAlive} label={t('paint.comeAlive')} />
          </>
        ) : null}
      </PlayStage>
    </div>
  )
}

/**
 * 스스로 그어지는 윤곽, 그리고 그 뒤의 반짝임 (§6.3).
 *
 * 결정 042의 `crayon-join`(from-only 키프레임)을 그대로 재사용한다 — 길이 0의 대시에서
 * 제 길이까지 자라므로, 조각마다 길이를 재지 않아도 각자 자기 길이만큼 그어진다. 조각들은
 * **동시에 시작한다**(스태거 없음): 스태거는 "차례로 완성되는 것"으로 읽히고, 이 그림은
 * 한 번에 나타나는 하나의 형상이다.
 *
 * 굵기는 자산 레이어의 상수다 (결정 058) — `outlines[0]`은 실루엣 경계라
 * `OUTLINE_WIDTH`, 나머지 정체성 획(눈·입·창문)은 `IDENTITY_WIDTH`. 두 수를 여기 적어
 * 두지 않는 이유는 S5(`ScratchAliveBoard`)가 같은 선을 다시 그리기 때문이다 — 소스가
 * 둘이면 한쪽만 고쳐진 순간 무대에 오른 그림의 선 굵기가 달라진다.
 *
 * 이 겹이 마운트되는 순간이 곧 공개의 시작이라, 연출의 박자는 전부 CSS의 지연에 있다.
 */
function RevealLayer({ art }: { art: SilhouetteArt }) {
  return (
    <svg
      data-testid="scratch-outline"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-stage-layer"
    >
      <g data-testid="scratch-sparkles" className="play-scratch-sparkles">
        {SPARKLES.map((at, index) => (
          <Sparkle key={index} testId={`scratch-sparkle-${index}`} at={at} className="" />
        ))}
      </g>

      {art.outlines.map((d, index) => (
        <path
          key={index}
          data-testid={`scratch-outline-${index}`}
          data-edge={index === 0 ? 'boundary' : 'identity'}
          className="play-scratch-outline play-scratch-join"
          d={d}
          pathLength={1}
          strokeDasharray="1 0"
          strokeWidth={index === 0 ? OUTLINE_WIDTH : IDENTITY_WIDTH}
        />
      ))}

      {/*
        채운 점 — **획이 다 그어진 뒤에** 톡 (결정 067).

        획은 자라고 점은 찍힌다. 대시로 자라게 할 길이가 없는 도형이라 `crayon-join`을
        빌릴 수 없기도 하지만, 빌릴 수 있었어도 그러지 않았을 것이다: 얼굴이 생기는
        마지막 한 박자가 이 그림에서 가장 반가운 순간이라 앞의 것들과 겹치지 않는 편이
        낫다. 시각은 윤곽 구간이 끝나는 자리(`--play-scratch-recede-at`)다.
      */}
      {/*
        채운 경로 (결정 076) — 점과 같은 박자에 같은 몸짓으로 찍힌다. 눈의 반사광이
        둘째 서브패스의 구멍이라 짝수-홀수 채움이다.
      */}
      {(art.fills ?? []).map((d, index) => (
        <path
          key={index}
          data-testid={`scratch-fill-${index}`}
          data-fill=""
          className="play-scratch-dot play-scratch-dot-pop"
          d={d}
          fillRule="evenodd"
        />
      ))}

      {(art.dots ?? []).map((dot, index) => (
        <circle
          key={index}
          data-testid={`scratch-dot-${index}`}
          className="play-scratch-dot play-scratch-dot-pop"
          cx={dot.cx}
          cy={dot.cy}
          r={dot.r}
        />
      ))}
    </svg>
  )
}

