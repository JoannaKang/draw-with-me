'use client'

import { useEffect, useRef, useState } from 'react'

import { AliveBoard } from './AliveBoard'
import { MakingScene } from './MakingScene'
import { PaintingBoard, type PaintedArtwork } from './PaintingBoard'
import { TracingBoard } from './TracingBoard'
import type { TracedArtwork } from './TracingSurface'
import { SubjectBoards } from '@/components/subjects/SubjectBoards'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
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
 * **작품 레코드는 전이에서만 쓴다** (§8.3 갱신 시점). 획마다 오는 스냅샷은 ref에 쌓일 뿐,
 * 서랍에 들어가는 것은 종이가 다음 장면으로 넘어가는 순간과 무대가 걷히는 순간뿐이다 —
 * 저장이 그리기의 프레임에 끼어들 이유가 없다.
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

/**
 * 전체 완성으로 떠나는 종이 (§5.8 · CTO 판정 4라운드).
 *
 * 완성 연출은 **남은 획 전부를 아이 눈앞에서 이어 그린다.** 그러니 S3을 떠나는 종이도
 * 그렇게 그려진 종이여야 한다 — 측정값(획별 80%)만 넘기면, 방금 이어 그려진 다리가
 * S4에서 다시 점선으로 돌아온다. 앱이 방금 그린 것을 도로 가져가는 장면이고, 그것은
 * 아이가 본 것과 다르다 (PRD 4.7).
 *
 * 나가는 두 길 중 **이 길에서만** 그렇다. 크레용 통으로 나간 종이는 이어 그려진 적이
 * 없으므로 지나간 구간 그대로이고(§5.7), 시계 만료도 이어 그리지 않는다(§8.1) — 그
 * 경로는 여기를 지나지 않는다.
 */
function wholePaper(paper: TracedArtwork): TracedArtwork {
  return {
    ...paper,
    strokes: paper.strokes.map((stroke) => ({ ...stroke, complete: true })),
  }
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

  /**
   * 마지막으로 본 색칠 종이 (결정 044).
   *
   * `latest`와 같은 구조의 S4판이다. 살아난 뒤에는 비운다 — 그 순간 레코드가 결정본을
   * 받았으므로, 무대가 걷힐 때 같은 내용을 한 번 더 밀어 넣을 이유가 없다.
   */
  const latestPainted = useRef<PaintedArtwork | null>(null)

  /** 지금 아이 앞에 있는 종이의 레코드 (§8.3). 고르는 판에서는 없다. */
  const record = useRef<string | null>(null)

  const send = (event: PlayEvent) => setStage((current) => nextStage(current, event))

  /*
   * 시계가 어디서 끝나든 그 시점까지가 담긴다 (§8.1).
   *
   * `ended`는 페이지가 판정하고(결정 037), 그 판정의 결과가 이 상자의 언마운트다 — 그래서
   * 만료를 여기서 다시 세지 않아도 마지막 종이가 서랍에 들어간다. 벽시계를 읽지 않으므로
   * 시간 계산이 두 곳으로 갈라지지도 않는다. 정지는 언마운트가 아니라 커버라(§8.2) 여기
   * 걸리지 않는다.
   *
   * 담는 것은 두 ref가 받아 둔 마지막 모습이다 — S3의 궤적과, 색칠 중이었다면 그 시점의
   * 채움까지 (§8.1 S3·S4 행). 이어 그리지도, 마저 칠하지도 않고 그대로.
   */
  useEffect(() => {
    return () => {
      const id = record.current
      if (id === null) return

      const paper = latest.current
      const painted = latestPainted.current
      if (paper === null && painted === null) return

      /* 단계는 보내지 않는다 — 색칠 중이던 종이는 색칠 중인 채로 남는다. */
      drawingsStore.update(id, {
        ...(paper === null ? {} : { traced: paper }),
        ...(painted === null ? {} : { painted }),
      })
    }
  }, [])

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
            /* 새 바퀴 = 새 종이. 앞 장의 것을 하나도 물려받지 않는다. */
            latest.current = null
            latestPainted.current = null
            record.current = null
            send({ kind: 'confirm', theme, variationKey })
          }}
        />
      ) : stage.kind === 'making' ? (
        <MakingScene
          paused={paused}
          onReveal={() => {
            /* 공개가 끝난 이 순간이 종이가 아이 앞에 놓인 순간이다 (§8.3 생성 시점).
               S2에서 시계가 끝났다면 여기까지 오지 않는다 — 그래서 레코드도 없다. */
            if (record.current === null) {
              record.current = drawingsStore.open(
                stage.theme,
                stage.variationKey,
                motionOf(stage.theme, stage.variationKey),
              )
            }
            send({ kind: 'reveal' })
          }}
        />
      ) : stage.kind === 'tracing' ? (
        <TracingBoard
          /* 테마 → 자산은 언제나 이 한 경로다 (`artRegistry`). 빠진 테마는 폴백이 받는다. */
          art={tracingArtFor(stage.theme)}
          revealing
          onArtwork={(artwork) => {
            latest.current = artwork
          }}
          onToPaint={(reason) => {
            const drawn = latest.current ?? blankPaper(tracingArtFor(stage.theme))
            /* 완성으로 나가는 길에서만 획이 온전해진다 — 통으로 나간 종이는 그대로. */
            const traced = reason === 'complete' ? wholePaper(drawn) : drawn
            /* 서랍에 들어갈 것도 같은 종이다: 무대가 걷힐 때 측정값으로 되돌아가지 않게. */
            latest.current = traced
            if (record.current) {
              drawingsStore.update(record.current, { stage: 'colouring', traced })
            }
            send({ kind: 'toPaint', traced })
          }}
        />
      ) : stage.kind === 'painting' ? (
        <PaintingBoard
          colouring={colouringArtFor(stage.theme)}
          traced={stage.traced}
          onArtwork={(painted) => {
            latestPainted.current = painted
          }}
          onComeAlive={(painted) => {
            if (record.current) {
              drawingsStore.update(record.current, { stage: 'alive', painted })
            }
            /* 결정본이 들어갔다 — 무대가 걷힐 때 같은 것을 한 번 더 밀지 않는다. */
            latestPainted.current = null
            send({ kind: 'comeAlive', painted })
          }}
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
