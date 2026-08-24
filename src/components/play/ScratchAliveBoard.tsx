'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { AliveStage } from './AliveStage'
import type { ScratchArtwork } from './FillingBoard'
import { SubjectName } from './SubjectName'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { crayonVar } from '@/lib/paint/palette'
import { subjectNameStem } from '@/lib/subjects/naming'
import { IDENTITY_WIDTH, OUTLINE_WIDTH } from '@/lib/subjects/silhouette'
import type { MotionPreset } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * S5 살아나는 그림 — **단계 1의 겹과 나가는 시계** (scratch-loop §7.1 · §7.2).
 *
 * 무대와 몸짓은 `AliveStage`가 든다 (두 단계 공유). 이 보드가 더하는 것은 둘이다:
 *
 *   ① **무대에 오르는 두 겹** — 아이의 채움(실루엣에 오려진 한 겹)과 윤곽 한 겹 (§7.1).
 *      실루엣 **밖**의 낙서는 종이에 남고 무대에는 오르지 않는다: 무대에 서는 것은
 *      오려낸 소재이고, 배경 낙서가 함께 걸어 다니면 그것은 더 이상 "네가 칠한 공룡"이
 *      아니다. 자국은 하나도 지워지지 않는다 — 레코드에는 안팎 전부가 그대로 있다
 *      (§11.1 · PRD 4.7).
 *
 *   ② **다음 종이를 부르는 두 시계** (§7.2). 고르는 화면으로 돌아가지 않는다 —
 *      살아난 그림을 충분히 즐긴 뒤 다음 종이가 저절로 온다 (인사이트 6).
 *
 * 이름표는 무대에 남는다 (§6.4) — 작품과 함께 움직이지 않고, 저장 이미지에도 없다.
 */

/** 최소 감상 — 그림이 무대에 선 순간부터 이만큼은 절대 넘어가지 않는다 (§7.2). */
export const MIN_WATCH_MS = 20_000

/** 조용한 시간 — 마지막 아이 입력으로부터. 탭할 때마다 처음으로 되감긴다 (§7.2). */
export const QUIET_MS = 8_000

export function ScratchAliveBoard({
  artwork,
  motion,
  paused = false,
  onDrawAgain,
  onNextPaper,
}: {
  /** SF가 넘긴 종이 — 두 겹 그대로 (§11.1). */
  artwork: ScratchArtwork
  /** 이 그림이 살아나는 방식 (계약 10항 · `MOTION_PRESETS`). */
  motion: MotionPreset
  /** 커버 아래에서는 두 시계가 함께 멈춘다 (§9.4). */
  paused?: boolean
  /** 아이가 「또 그리기」를 톡 쳤다 — 다음 종이로 (§7.4, D-57 개정). */
  onDrawAgain: () => void
  /** 두 시계가 다 지났다 — 다음 종이가 저절로 온다 (§7.2). */
  onNextPaper: () => void
}) {
  const { t } = useLocale()
  const stem = subjectNameStem(artwork.theme, artwork.variationKey)

  /**
   * 무대에 선 뒤로 흐른 시간 — **정지 중에는 멈춘다** (§9.4).
   *
   * ref인 이유는 화면에 나타나지 않기 때문이다: 남은 시간도 흐른 시간도 아이도 보호자도
   * 보지 않는다. 벽시계는 핸들러·이펙트에서만 읽고 렌더에서는 한 번도 읽지 않는다
   * (결정 034의 원칙 · `MakingScene`·`FillingBoard`와 같은 규칙).
   */
  const clock = useRef<{ elapsed: number; since: number | null }>({ elapsed: 0, since: null })

  const activeMs = () => {
    const { elapsed, since } = clock.current
    return since === null ? elapsed : elapsed + (Date.now() - since)
  }

  /**
   * 다음 종이가 오는 시각 = `max(등장 + 20초, 마지막 입력 + 8초)` (§7.2).
   *
   * 두 값을 따로 재지 않고 **늦은 쪽 하나**로 든다. 탭마다 뒤로 밀리므로 계속 노는
   * 아이에게서는 영원히 오지 않는다 — 화면을 빼앗기는 경로가 구조적으로 없다.
   *
   * 탭 반응(≈0.6초)이 진행 중일 때 넘어가지 않는 것도 이 값이 지킨다: 어떤 탭이든
   * 8초를 뒤로 미니, 반응이 끝나기 전에 종이가 바뀌는 경우가 만들어지지 않는다.
   */
  const due = useRef(MIN_WATCH_MS)

  /** 탭이 시계를 되감았다는 신호. 값이 아니라 박자라 수가 곧 정체성이다. */
  const [beat, setBeat] = useState(0)

  /** 이 종이에서 이미 나갔는가 — 래치 하나 (다른 화면의 문과 같은 처리). */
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

  return (
    <AliveStage
      paper={artwork}
      motion={motion}
      onTap={() => {
        /* 아이가 아직 놀고 있다 — 조용한 시계를 처음으로 되감는다 (§7.2). */
        due.current = Math.max(MIN_WATCH_MS, activeMs() + QUIET_MS)
        setBeat((count) => count + 1)
      }}
      onDrawAgain={() => {
        gone.current = true
        onDrawAgain()
      }}
      overlay={<SubjectName label={t(`${stem}.name`)} alt={t(`${stem}.nameAlt`)} />}
    >
      <ScratchArtworkLayers artwork={artwork} />
    </AliveStage>
  )
}

/**
 * 아이의 채움 한 겹 + 윤곽 한 겹 (§7.1 · §11.1).
 *
 * SF의 마지막 프레임과 같은 그림이어야 한다 — 다시 그리는 것이 아니라 **같은 그림이
 * 무대에 오르는 것**이다 (결정 044). 그래서 자국은 SF가 쓰던 것과 같은 목록·같은 색·
 * 같은 굵기이고, 윤곽 굵기는 SF와 **같은 상수 하나**에서 온다 (`OUTLINE_WIDTH`·
 * `IDENTITY_WIDTH` — 결정 058).
 *
 * 다른 것은 하나뿐이다: 실루엣 **밖**의 물러난 겹이 오지 않는다. 그 겹은 종이의 것이고
 * (§6.3 — 지워지지 않고 종이에 남는다), 무대에 서는 것은 오려낸 소재다.
 */
export function ScratchArtworkLayers({ artwork }: { artwork: ScratchArtwork }) {
  /** 오려내기 clip 하나. 무대마다 다른 id라 두 그림이 한 화면에 있어도 섞이지 않는다. */
  const clip = useId()

  return (
    <>
      <svg
        data-testid="scratch-alive-marks"
        aria-hidden="true"
        viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
        className="play-stage-layer"
      >
        <defs>
          <clipPath id={clip}>
            <path d={artwork.silhouette.silhouette} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clip})`}>
          {artwork.marks.map((mark, index) => (
            <path
              key={index}
              className="play-paint-mark"
              data-colour={mark.colour}
              stroke={crayonVar(mark.colour)}
              strokeWidth={mark.width}
              d={mark.d}
            />
          ))}
        </g>
      </svg>

      <svg
        data-testid="scratch-alive-outline"
        aria-hidden="true"
        viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
        className="play-stage-layer"
      >
        {artwork.silhouette.outlines.map((d, index) => (
          <path
            key={index}
            data-edge={index === 0 ? 'boundary' : 'identity'}
            className="play-scratch-outline"
            d={d}
            strokeWidth={index === 0 ? OUTLINE_WIDTH : IDENTITY_WIDTH}
          />
        ))}

        {/* 채운 점도 같은 겹에 — 무대에서는 연출 없이 이미 찍혀 있다 (결정 067). */}
        {(artwork.silhouette.dots ?? []).map((dot, index) => (
          <circle
            key={index}
            className="play-scratch-dot"
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
          />
        ))}
      </svg>
    </>
  )
}
