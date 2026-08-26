'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * 다음 종이를 부르는 두 시계 — S5 (scratch-loop §7.2 · scene-reveal §8 나가는 문).
 *
 * 고르는 화면으로 돌아가지 않는다 (인사이트 6): 살아난 그림을 충분히 즐긴 뒤 다음 종이가
 * 저절로 온다. **긁기와 칠하기가 같은 시계를 쓴다** — 아이 쪽에서는 같은 화면이고, 무대에
 * 오르는 겹만 다르다.
 *
 * 다음 종이가 오는 시각 = `max(등장 + 20초, 마지막 입력 + 8초)`. 두 값을 따로 재지 않고
 * **늦은 쪽 하나**로 든다: 탭마다 뒤로 밀리므로 계속 노는 아이에게서는 영원히 오지 않고,
 * 화면을 빼앗기는 경로가 구조적으로 없다. 탭 반응(≈0.6초)이 진행 중일 때 넘어가지 않는
 * 것도 이 값이 지킨다.
 *
 * 시계는 ref다 — 남은 시간도 흐른 시간도 화면에 나타나지 않는다. 벽시계는 핸들러·
 * 이펙트에서만 읽고 렌더에서는 한 번도 읽지 않는다 (결정 034).
 */

/** 최소 감상 — 그림이 무대에 선 순간부터 이만큼은 절대 넘어가지 않는다 (§7.2). */
export const MIN_WATCH_MS = 20_000

/** 조용한 시간 — 마지막 아이 입력으로부터. 탭할 때마다 처음으로 되감긴다 (§7.2). */
export const QUIET_MS = 8_000

export type AutoNextPaper = {
  /** 아이가 아직 놀고 있다 — 조용한 시계를 처음으로 되감는다. */
  readonly playing: () => void
  /** 아이가 문으로 나갔다 — 시계를 끈다. 한 종이에 한 번뿐인 래치다. */
  readonly leave: () => void
}

export function useAutoNextPaper({
  paused,
  onNextPaper,
}: {
  /** 커버 아래에서는 두 시계가 함께 멈춘다 (§9.4). */
  paused: boolean
  /** 두 시계가 다 지났다 — 다음 종이가 저절로 온다 (§7.2). */
  onNextPaper: () => void
}): AutoNextPaper {
  const clock = useRef<{ elapsed: number; since: number | null }>({ elapsed: 0, since: null })

  const activeMs = () => {
    const { elapsed, since } = clock.current
    return since === null ? elapsed : elapsed + (Date.now() - since)
  }

  const due = useRef(MIN_WATCH_MS)

  /** 탭이 시계를 되감았다는 신호. 값이 아니라 박자라 수가 곧 정체성이다. */
  const [beat, setBeat] = useState(0)

  /** 이 종이에서 이미 나갔는가 — 래치 하나. */
  const gone = useRef(false)

  const call = useRef(onNextPaper)
  useEffect(() => {
    call.current = onNextPaper
  })

  useEffect(() => {
    if (paused || gone.current) return

    const running = clock.current
    running.since = Date.now()

    const timer = window.setTimeout(
      () => {
        if (gone.current) return
        gone.current = true
        call.current()
      },
      Math.max(0, due.current - activeMs()),
    )

    return () => {
      window.clearTimeout(timer)
      if (running.since !== null) {
        running.elapsed += Date.now() - running.since
        running.since = null
      }
    }
  }, [paused, beat])

  return {
    playing: () => {
      due.current = Math.max(MIN_WATCH_MS, activeMs() + QUIET_MS)
      setBeat((count) => count + 1)
    },
    leave: () => {
      gone.current = true
    },
  }
}
