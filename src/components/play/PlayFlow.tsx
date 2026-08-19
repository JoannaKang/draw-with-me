'use client'

import { useRef, useState } from 'react'

import { AliveBoard } from './AliveBoard'
import { MakingScene } from './MakingScene'
import { PaintingBoard, type PaintedArtwork } from './PaintingBoard'
import { TracingBoard } from './TracingBoard'
import type { TracedArtwork } from './TracingSurface'
import { SubjectBoards } from '@/components/subjects/SubjectBoards'
import { colouringArtFor, tracingArtFor } from '@/lib/subjects/artRegistry'
import { THEMES, type MotionPreset, type ThemeSlug } from '@/lib/subjects/themes'
import { VARIATIONS } from '@/lib/subjects/variations'
import type { TracingArt } from '@/lib/subjects/tracing'

/**
 * 놀이 루프 한 바퀴 — S1 → S2 → S3 → S4 → S5 → S1 (play-loop §2 · screen-map §2).
 *
 * 아이에게 이것은 다섯 화면이 아니라 **한 장의 종이를 두고 벌어지는 일들**이다 (§1 ·
 * D-43). 그래서 이 컴포넌트가 하는 일은 화면을 고르는 것이 아니라 **종이를 다음 장면에
 * 넘기는 것**이다: S3이 그은 것을 S4가 받고, S4가 칠한 것을 S5가 무대에 올린다. 어느
 * 단계에서도 다시 그리지 않는다 (PRD 4.7 · 결정 043·044).
 *
 * 한 바퀴가 끝나면 **언제나 S1a 테마판**으로 돌아간다 (결정 030 / D-39). 되돌아온 판이
 * 직전에 고른 테마의 변주판이면 아이는 같은 것을 다시 고르게 되고, 그건 새 바퀴가 아니다.
 *
 * **여기에는 작품 레코드도 카운트도 없다** (§8.3 · §8.4). 저장은 다음 단계의 일이고, 이
 * 컴포넌트가 아는 것은 지금 무대에 무엇이 서 있는가뿐이다.
 */

/** 지금 무대에 서 있는 것. `subject`만 종이가 없는 상태다. */
export type PlayStage =
  | { readonly kind: 'subject' }
  | { readonly kind: 'making'; readonly theme: ThemeSlug; readonly variationKey: string }
  | { readonly kind: 'tracing'; readonly theme: ThemeSlug; readonly variationKey: string }
  | {
      readonly kind: 'painting'
      readonly theme: ThemeSlug
      readonly variationKey: string
      readonly traced: TracedArtwork
    }
  | {
      readonly kind: 'alive'
      readonly theme: ThemeSlug
      readonly variationKey: string
      readonly painted: PaintedArtwork
    }

/** 무대에서 실제로 일어난 일. 하나하나가 아이의 손이나 시계가 만든 사건이다. */
export type PlayEvent =
  | { readonly kind: 'confirm'; readonly theme: ThemeSlug; readonly variationKey: string }
  | { readonly kind: 'reveal' }
  | { readonly kind: 'toPaint'; readonly traced: TracedArtwork }
  | { readonly kind: 'comeAlive'; readonly painted: PaintedArtwork }
  | { readonly kind: 'drawAgain' }

/**
 * 다음 무대 — 순수 함수 하나 (screen-map §2의 전이 그대로).
 *
 * **일어날 수 없는 전이는 조용히 아무 일도 아니다.** 던지지도, 알리지도, 기록하지도
 * 않는다: 무실패 원칙은 코드 층위에도 적용된다 (`sessionClock`과 같은 규칙, CLAUDE.md
 * 규칙 4). 같은 값을 그대로 돌려주므로 React는 아무것도 다시 그리지 않는다 — 두 번 온
 * `reveal`이나 한 프레임에 겹친 두 번의 탭이 여기서 하나로 접힌다.
 */
export function nextStage(stage: PlayStage, event: PlayEvent): PlayStage {
  switch (event.kind) {
    case 'confirm':
      return stage.kind === 'subject'
        ? { kind: 'making', theme: event.theme, variationKey: event.variationKey }
        : stage

    case 'reveal':
      return stage.kind === 'making'
        ? { kind: 'tracing', theme: stage.theme, variationKey: stage.variationKey }
        : stage

    case 'toPaint':
      return stage.kind === 'tracing'
        ? {
            kind: 'painting',
            theme: stage.theme,
            variationKey: stage.variationKey,
            traced: event.traced,
          }
        : stage

    case 'comeAlive':
      return stage.kind === 'painting'
        ? {
            kind: 'alive',
            theme: stage.theme,
            variationKey: stage.variationKey,
            painted: event.painted,
          }
        : stage

    case 'drawAgain':
      return stage.kind === 'alive' ? { kind: 'subject' } : stage
  }
}

/**
 * 이 그림이 살아나는 방식 (계약 10항 · `MOTION_PRESETS`).
 *
 * 변주가 프리셋을 자체 지정한다 (결정 025 / D-30 — 수영하는 공룡은 `swim`).
 * `plain`이거나 목록에 없으면 테마 기본 동작이다.
 */
function motionOf(theme: ThemeSlug, variationKey: string): MotionPreset {
  const variation = VARIATIONS[theme].find((one) => one.slug === variationKey)
  return variation?.motion ?? THEMES.find((one) => one.slug === theme)?.motion ?? 'bounce'
}

/**
 * 한 획도 긋지 않고 통을 연 종이 (§5.7).
 *
 * 빈 종이도 종이다 — 아이가 한 일이 없을 뿐이지 잘못한 것이 없으므로, 색칠은 그대로
 * 열린다. 되돌리는 문도, 채근하는 문구도 없다.
 */
function blankPaper(art: TracingArt): TracedArtwork {
  return { art, trails: [], strokes: art.strokes.map(() => ({ spans: [], complete: false })) }
}

export function PlayFlow({ paused = false }: { paused?: boolean }) {
  const [stage, setStage] = useState<PlayStage>({ kind: 'subject' })

  /**
   * 마지막으로 본 종이 (결정 043).
   *
   * 렌더에 쓰이지 않으므로 ref다 — 획 하나마다 화면을 다시 그리지 않는다. S3이 나가는
   * 신호(`onToPaint`)와 종이를 넘기는 신호(`onArtwork`)를 나눠 둔 것이 그 구조이고,
   * 여기서 둘이 다시 만난다.
   */
  const latest = useRef<TracedArtwork | null>(null)

  const send = (event: PlayEvent) => setStage((current) => nextStage(current, event))

  return (
    /*
     * 정지 중에는 무대 위에서 도는 것이 전부 선다 (§8.2 / D-60). 커버는 이 상자 밖에
     * 있어(page.tsx) 커버 자신은 계속 살아 있다.
     */
    <div
      data-testid="play-flow"
      className={`flex min-h-0 w-full flex-1 flex-col ${paused ? 'play-paused' : ''}`}
    >
      {stage.kind === 'subject' ? (
        <SubjectBoards
          onConfirm={(theme, variationKey) => {
            latest.current = null
            send({ kind: 'confirm', theme, variationKey })
          }}
        />
      ) : stage.kind === 'making' ? (
        <MakingScene paused={paused} onReveal={() => send({ kind: 'reveal' })} />
      ) : stage.kind === 'tracing' ? (
        <TracingBoard
          /* 테마 → 자산은 언제나 이 한 경로다 (`artRegistry`). 빠진 테마는 폴백이 받는다. */
          art={tracingArtFor(stage.theme)}
          revealing
          onArtwork={(artwork) => {
            latest.current = artwork
          }}
          onToPaint={() =>
            send({
              kind: 'toPaint',
              traced: latest.current ?? blankPaper(tracingArtFor(stage.theme)),
            })
          }
        />
      ) : stage.kind === 'painting' ? (
        <PaintingBoard
          colouring={colouringArtFor(stage.theme)}
          traced={stage.traced}
          onComeAlive={(painted) => send({ kind: 'comeAlive', painted })}
        />
      ) : (
        <AliveBoard
          painted={stage.painted}
          motion={motionOf(stage.theme, stage.variationKey)}
          onDrawAgain={() => send({ kind: 'drawAgain' })}
        />
      )}
    </div>
  )
}
