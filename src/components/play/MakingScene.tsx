'use client'

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import { PlayStage } from './PlayStage'
import { GUIDE_WIDTH, STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * S2 도안 만드는 중 — S2-A (play-loop §3 · 결정 038 / D-41).
 *
 * 아이의 질문은 "내가 고른 게 어떻게 되는 거야?"이고, 이 화면의 답은 **보여주는 것**이다:
 * 크레용 한 자루가 종이 위로 올라와 한 획을 긋고, 반짝이 하나가 튀고, 물러난다. 그게
 * 전부다 — 조작도, 진행 표시도, 문구도 없다.
 *
 * **문구가 없는 것이 이 화면의 규격이다** (D-41). `prompt.making` = "도안 만드는 중…"은
 * 열린 대기를 설명하는 문구이고, 여기에는 기다릴 것이 없다 — 자산은 이미 도착해 있고
 * 1.2초는 아이가 사건을 보기 위한 시간이다. 1.2초 떴다 사라지는 문장은 읽히지 않고
 * 깜빡임으로 보인다 (§3.2). 그 키는 SX 라운드의 S2-B에서 처음 렌더된다.
 *
 * 조작이 없다는 말의 뜻은 §3.4에 정확히 적혀 있다 — **탭하면 반짝이지만 아무것도
 * 진행시키지 않고 아무것도 건너뛰지 않는다.** 무반응은 2세에게 고장 신호이고(§2.1),
 * 건너뛰기가 있으면 그것은 "빨리 넘기는 법"이 되어 1.2초가 지키려던 것이 사라진다.
 */

/**
 * 최소 표시 시간 (§3.2 · D-41).
 *
 * S2-A의 전체 길이이자 S2-B 대기 루프의 첫 박자 길이다. 한 박자만으로 완결된 그림이어야
 * 한다는 요구가 이 값과 아래 연출을 함께 묶는다 — `--play-making`이 그 짝이다.
 */
export const MAKING_MS = 1200

/**
 * 크레용이 긋는 한 획. 도안이 아니라 연출이라 테마와 무관하게 언제나 같다.
 *
 * 길이(759단위)와 마루·골은 그대로 두고 시작점만 무대와 함께 옮겼다 (4라운드, 무대 폭
 * 1400 → 1900): 획의 가운데가 무대의 가운데(950)에 오도록 x + 250. `globals.css`의
 * `making-crayon` 궤적은 이 시작점 기준의 상대 좌표라 손댈 것이 없다.
 */
const MARK = 'M 570 560 q 127 -140 253 0 q 127 140 253 0 q 127 -140 253 0'

/** 획이 시작되는 자리 — 크레용 그룹의 원점이다. */
const MARK_START: StagePoint = { x: 570, y: 560 }

/** 반짝이 하나 (§3.1 ⑥ 손그림 반짝이). 그은 획 아래, 획이 반쯤 그어졌을 즈음. */
const SPARKLE_AT: StagePoint = { x: 950, y: 700 }

const SPARKLE_SIZE = GUIDE_WIDTH * 0.9
const INK_WIDTH = GUIDE_WIDTH * 0.14

export function MakingScene({
  paused = false,
  onReveal,
}: {
  /** 세션이 멈춰 있는가 — 연출과 1.2초 시계가 함께 멈춘다 (§8.2 / D-60). */
  paused?: boolean
  /** 1.2초가 지났다. 딱 한 번 불린다 — 공개는 한 번뿐인 사건이다 (§3.5). */
  onReveal: () => void
}) {
  /** 탭 한 번 = 반짝이 하나. 번호가 곧 정체성이라 연타에도 매번 다시 튄다 (§3.4). */
  const [tap, setTap] = useState<{ readonly at: StagePoint; readonly count: number } | null>(
    null,
  )

  /**
   * 남은 시간 (§8.2 — "S2 연출과 최소 표시 1.2초 시계가 함께 멈춘다").
   *
   * 시계를 ref에 두는 이유는 그것이 화면에 나타나지 않기 때문이다 — 남은 시간은 아이도
   * 보호자도 보지 않는다. 정지가 걸리면 타이머를 걷어 내면서 흘러간 만큼을 빼고, 재개하면
   * 남은 만큼으로 다시 건다. 벽시계는 핸들러·이펙트에서만 읽는다 (결정 034의 원칙).
   */
  const remaining = useRef(MAKING_MS)
  const done = useRef(false)

  /** 부모가 매 렌더 새 함수를 넘겨도 시계가 다시 감기지 않게 (§3.4 — 단축 경로 없음). */
  const reveal = useRef(onReveal)
  useEffect(() => {
    reveal.current = onReveal
  })

  useEffect(() => {
    if (paused || done.current) return

    const from = Date.now()
    const timer = window.setTimeout(() => {
      if (done.current) return
      done.current = true
      reveal.current()
    }, remaining.current)

    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(0, remaining.current - (Date.now() - from))
    }
  }, [paused])

  /**
   * 탭 (§3.4). 무상태다 — 상태 기계의 어느 값도 움직이지 않고, 시계도 그대로다.
   *
   * 반짝이는 손가락이 닿은 자리에서 튄다. 자리를 못 읽는 화면(크기 0)에서는 무대
   * 가운데로 대신한다 — 예외를 던지지 않는다 (CLAUDE.md 규칙 4).
   */
  const sparkle = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const readable = rect.width > 0 && rect.height > 0
    const point: StagePoint = readable
      ? {
          x: (event.clientX - rect.left) * (STAGE_VIEWBOX.width / rect.width),
          y: (event.clientY - rect.top) * (STAGE_VIEWBOX.height / rect.height),
        }
      : { x: STAGE_VIEWBOX.width / 2, y: STAGE_VIEWBOX.height / 2 }

    const at = Number.isFinite(point.x) && Number.isFinite(point.y)
      ? point
      : { x: STAGE_VIEWBOX.width / 2, y: STAGE_VIEWBOX.height / 2 }

    setTap((current) => ({ at, count: (current?.count ?? 0) + 1 }))
  }

  return (
    /* 도구 띠는 비어 있고, 자리만 지킨다 (§3.1 · §2.2). */
    <PlayStage>
      <div
        data-testid="making-scene"
        className={`absolute inset-0 ${paused ? 'play-paused' : ''}`}
        onPointerDown={sparkle}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
          className="h-full w-full"
        >
          {/* 그어지고 있는 획. 도안이 아니라 크레용이 남기는 자국이다. */}
          <path
            data-testid="making-mark"
            className="play-making-mark"
            d={MARK}
            pathLength={1}
            strokeWidth={GUIDE_WIDTH * 0.7}
          />

          <g transform={`translate(${MARK_START.x} ${MARK_START.y})`}>
            <g data-testid="making-crayon" className="play-making-crayon">
              <Crayon />
            </g>
          </g>

          <Sparkle
            testId="making-sparkle"
            at={SPARKLE_AT}
            className="play-making-sparkle"
          />

          {/* 탭의 대답 (§3.4). 상태를 바꾸지 않는 대답도 대답이다. */}
          {tap === null ? null : (
            <Sparkle
              key={tap.count}
              testId="making-tap-sparkle"
              at={tap.at}
              className="play-sparkle"
            />
          )}
        </svg>
      </div>
    </PlayStage>
  )
}

/**
 * 크레용 한 자루 — 촉이 원점이다.
 *
 * 색은 전부 기존 토큰이다 (결정 033). 이것은 아이가 칠하는 재료가 아니라 화면에 놓인
 * 물건이라, S3의 닫힌 통과 같은 색을 쓴다.
 */
function Crayon() {
  return (
    <g
      transform="rotate(28)"
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth={GUIDE_WIDTH * 0.1}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect
        x={-26}
        y={-215}
        width={52}
        height={160}
        rx={14}
        fill="var(--color-point-red)"
      />
      <path d="M -26 -55 L 0 0 L 26 -55 Z" fill="var(--color-mustard)" />
      <path d="M -26 -95 H 26" />
    </g>
  )
}

/** 손그림 반짝이 하나 (톤앤매너 §5 ⑥) — 네 갈래, 그려진 것처럼 열려 있다. */
function Sparkle({
  testId,
  at,
  className,
}: {
  testId: string
  at: StagePoint
  className: string
}) {
  const arm = SPARKLE_SIZE / 2
  const gap = arm * 0.35

  return (
    <g
      data-testid={testId}
      className={className}
      transform={`translate(${at.x} ${at.y})`}
      strokeWidth={INK_WIDTH}
    >
      <path
        d={`M 0 ${-arm} V ${-gap} M 0 ${gap} V ${arm} M ${-arm} 0 H ${-gap} M ${gap} 0 H ${arm}`}
      />
    </g>
  )
}
