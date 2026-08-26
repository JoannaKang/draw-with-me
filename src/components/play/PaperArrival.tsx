'use client'

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'

import { PlayStage } from './PlayStage'
import { Sparkle } from './Sparkle'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * S2 종이 오기 — 단계 1 (scratch-loop §4 · 결정 052 / D-64).
 *
 * 아이의 질문은 "이제 뭐 해?"이고, 이 화면의 답은 **빈 종이 한 장**이다: 위에서 살짝
 * 기울어 내려와 무대에 앉고, 도장 팝으로 반듯해지고, 반짝이 하나가 모서리에서 튄다.
 * 0.8초, 그게 전부다.
 *
 * **화면의 메시지는 없다** (§4.1 · §2.7). 종이가 놓이는 것이 메시지이고, 놓일 종이에
 * 아무것도 그려져 있지 않은 것이 단계 1의 전부다 — 그래서 play-loop §3.2의 1.2초 크레용
 * 연출은 여기 오지 않는다 (단계 2로 휴면): 종이 위에서 크레용이 획을 긋는 그림은 **없는
 * 도안을 약속하는 그림**이 된다.
 *
 * **첫 종이와 자동 다음 종이가 같은 연출이다** (§4.2 · §7.2). 아이가 배워야 할 문법이
 * 하나이고, 그래서 이 컴포넌트는 자기가 몇 번째 종이인지 알지 못한다. 다른 것은 하나뿐
 * — 앞 그림이 있으면 그것이 **아래로 들어간다**(`under`). 살아난 그림을 무대 밖으로
 * 걸어 나가게 하지 않는다: 사라진 그림은 2세에게 없어진 그림이고(play-loop §7.3 금지
 * 목록), 새 종이가 덮는 것은 문구점의 종이가 쌓이는 물리다.
 */

/** 내려앉음 0.6초 + 숨 0.2초 (§4.2). `--play-arrival`이 그 짝이다. */
export const ARRIVAL_MS = 800

/** 숨 구간에 반짝이 하나가 튀는 자리 — 종이 오른쪽 위 모서리 언저리 (§4.2). */
const SPARKLE_AT: StagePoint = { x: 1560, y: 250 }

export function PaperArrival({
  paused = false,
  covered = false,
  tools,
  under,
  onSettled,
}: {
  /** 커버 아래에서는 연출도 도착 시계도 함께 멈춘다 (§9.4 · 결정 034 / D-60). */
  paused?: boolean
  /**
   * 덮인 종이인가 — 긁는 종이(SR)의 S2다 (scene-reveal §9 S2 행 · §2.4).
   *
   * **연출도 시계도 그대로이고, 내려오는 종이의 면만 덮개 잉크가 된다.** 크림 종이가
   * 앉은 뒤 덮개가 따로 나타나면 0.8초 경계에서 종이가 한 번 갈아 끼워지는 것으로
   * 보이고, 그러면 아이가 긁을 물건이 어디서 왔는지 알 수 없다 — 내려온 그 종이가
   * 그대로 긁히는 것이 이 놀이의 물리다 (§3.1).
   */
  covered?: boolean
  /**
   * 도구 띠에 서 있는 것 — 단계 1에서는 색 패드 줄이다 (§4.1 · §4.4 · D-64).
   *
   * 재료가 종이보다 먼저 와 있는 편이 자연스럽고, 그래야 이 0.8초 동안 도구 띠가
   * 무반응인 자리로 남지 않는다 (§3.1 규칙 4). 무엇이 서는지는 흐름이 정한다 — 이
   * 화면은 자기가 몇 번째 종이인지 모르는 것과 같은 이유로 색도 들지 않는다.
   */
  tools?: ReactNode
  /** 앞 종이 — 있으면 새 종이 아래에 그대로 남는다 (§7.2 전환 연출). */
  under?: ReactNode
  /** 종이가 앉았다. 딱 한 번 불린다 — 도착은 한 번뿐인 사건이다. */
  onSettled: () => void
}) {
  /** 탭 한 번 = 반짝이 하나. 번호가 곧 정체성이라 연타에도 매번 다시 튄다 (§4.3). */
  const [tap, setTap] = useState<{ readonly at: StagePoint; readonly count: number } | null>(null)

  /**
   * 남은 시간 (§9.4 "S2 연출과 도착 시계는 함께 멈춘다").
   *
   * 시계가 ref인 이유는 화면에 나타나지 않기 때문이다 — 남은 시간은 아이도 보호자도
   * 보지 않는다. 정지가 걸리면 타이머를 걷어 내면서 흘러간 만큼을 빼고, 재개하면 남은
   * 만큼으로 다시 건다. 벽시계는 핸들러·이펙트에서만 읽는다 (결정 034 · `MakingScene`).
   */
  const remaining = useRef(ARRIVAL_MS)
  const done = useRef(false)

  /** 부모가 매 렌더 새 함수를 넘겨도 시계가 다시 감기지 않게. */
  const settled = useRef(onSettled)
  useEffect(() => {
    settled.current = onSettled
  })

  useEffect(() => {
    if (paused || done.current) return

    const from = Date.now()
    const timer = window.setTimeout(() => {
      if (done.current) return
      done.current = true
      settled.current()
    }, remaining.current)

    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(0, remaining.current - (Date.now() - from))
    }
  }, [paused])

  /**
   * 탭 (§4.3 · §3.3). 무상태다 — 도착을 앞당기지도, 전환을 취소하지도 않는다.
   *
   * 반짝이는 손이 닿은 자리에서 튄다. 자리를 못 읽는 화면(크기 0)에서는 무대 가운데로
   * 대신한다 — 예외를 던지지 않는다 (CLAUDE.md 규칙 4 · `MakingScene`과 같은 처리).
   */
  const sparkle = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const readable = rect.width > 0 && rect.height > 0
    const middle: StagePoint = { x: STAGE_VIEWBOX.width / 2, y: STAGE_VIEWBOX.height / 2 }
    const point: StagePoint = readable
      ? {
          x: (event.clientX - rect.left) * (STAGE_VIEWBOX.width / rect.width),
          y: (event.clientY - rect.top) * (STAGE_VIEWBOX.height / rect.height),
        }
      : middle

    const at = Number.isFinite(point.x) && Number.isFinite(point.y) ? point : middle

    setTap((current) => ({ at, count: (current?.count ?? 0) + 1 }))
  }

  return (
    /* 무대도 띠도 화면마다 같은 자리 같은 높이다 (§9.2) — 띠가 비어도 마찬가지다. */
    <PlayStage tools={tools}>
      {under}

      <div
        data-testid="paper-arrival"
        className={`play-paper-arrival ${covered ? 'play-paper-arrival-covered' : ''} ${
          paused ? 'play-paused' : ''
        }`}
        onPointerDown={sparkle}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
          className="h-full w-full"
        >
          {/* 숨 0.2초의 반짝이 하나 — 파티클 분출이 아니다 (§4.2 · PRD 4.7). */}
          <Sparkle testId="arrival-sparkle" at={SPARKLE_AT} className="play-arrival-sparkle" />

          {/* 탭의 대답 (§4.3). 상태를 바꾸지 않는 대답도 대답이다. */}
          {tap === null ? null : (
            <Sparkle
              key={tap.count}
              testId="arrival-tap-sparkle"
              at={tap.at}
              className="play-sparkle"
            />
          )}
        </svg>
      </div>
    </PlayStage>
  )
}
