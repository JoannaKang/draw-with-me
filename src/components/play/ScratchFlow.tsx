'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { AliveStill } from './AliveStage'
import { FillingBoard, type ScratchArtwork } from './FillingBoard'
import { PadRow } from './PadRow'
import { PaperArrival } from './PaperArrival'
import { usePickBoardKey } from './PickBoardDoor'
import { SceneAliveBoard, SceneHeroPiece, ScenePaperStill } from './SceneAliveBoard'
import { SceneBoard, isSceneArtwork } from './SceneBoard'
import { ScratchAliveBoard, ScratchArtworkLayers } from './ScratchAliveBoard'
import { SubjectBoards } from '@/components/subjects/SubjectBoards'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { DEFAULT_PAD, type PadColour } from '@/lib/paint/palette'
import { findDesign } from '@/lib/subjects/categories'
import { sceneSlugOf } from '@/lib/subjects/paperMode'
import {
  first,
  nextBlock,
  paperAt,
  sessionPlaylist,
  type PaperChoice,
  type Playlist,
} from '@/lib/subjects/playlist'
import { currentRotation } from '@/lib/subjects/rotation'
import { sceneArtOf } from '@/lib/subjects/sceneArt'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'
import { THEMES, type MotionPreset, type ThemeSlug } from '@/lib/subjects/themes'

/**
 * 놀이 루프 — S1 → S2 → **SR 또는 SF** → S5 → S2 → … (scratch-loop §2.1 · 결정 052 ·
 * scene-reveal §2.4 · §11 단계 4).
 *
 * **종이 한 장마다 모드가 갈린다** (`paperModeOf`). 장면 자산이 있는 도안은 덮인 종이가
 * 되어 긁히고(SR), 없는 도안은 빈 종이가 되어 칠해진다(SF) — 목록도 판도 순서도 하나
 * 바뀌지 않고, 바뀌는 것은 그 종이 위에서 손이 하는 일뿐이다. 지금은 공룡·동물·바다
 * 블록의 종이 전부(결정 076 · 동물 라운드)와 다른 카테고리의 대표 도안에 장면이 있으므로,
 * 그 세 블록은 끝까지 긁고 다른 블록은 첫 장을 긁은 뒤 채움 루프로 이어진다.
 *
 * 아이에게 이것은 화면 넷이 아니라 **한 장의 종이를 두고 벌어지는 일들**이다 (D-43).
 * 그래서 이 컴포넌트가 하는 일은 화면을 고르는 것이 아니라 **종이를 다음 장으로
 * 넘기는 것**이다: SF가 칠한 것을 S5가 무대에 올리고, S5 뒤에는 다음 종이가 저절로
 * 내려온다.
 *
 * **고르는 화면으로 돌아가지 않는다** (인사이트 6 · §8.1). S1은 세션의 문이지 루프의
 * 일부가 아니다 — 세션 첫 종이 1회, 그리고 보호자가 코너의 열쇠로 열 때뿐이다. 무엇이
 * 다음에 오는지는 세션 시작 시점에 정해진 재생 목록이 안다 (§7.3 · `playlist.ts`).
 *
 * **단계 2의 흐름(`PlayFlow`)은 그대로 살아 있다** (§2.4 — 휴면은 삭제가 아니다).
 * 두 흐름은 같은 무대·같은 세션 틀·같은 S5 몸짓을 쓰고, 갈라지는 것은 종이 위의
 * 문법뿐이다.
 *
 * **작품 레코드는 전이에서만 쓴다** (§11.2 · `PlayFlow`와 같은 규율). 자국마다 오는
 * 스냅샷은 ref에 쌓일 뿐, 서랍에 들어가는 것은 종이가 달라지는 순간과 무대가 걷히는
 * 순간뿐이다 — 저장이 그리기의 프레임에 끼어들 이유가 없다.
 */

/** 살아난 그림이 아직 무대에 남아 있다 — 다음 종이가 덮는 동안 (§7.2). */
type Leaving = {
  readonly artwork: ScratchArtwork
  readonly motion: MotionPreset
}

/** 지금 무대에 서 있는 것. `subject`만 종이가 없는 상태다. */
export type ScratchStage =
  | { readonly kind: 'subject' }
  | {
      readonly kind: 'paper'
      readonly choice: PaperChoice
      /** 이 세션의 몇 번째 종이인가 — 새 종이는 새 보드다 (결정 056). */
      readonly sheet: number
      readonly leaving: Leaving | null
    }
  | { readonly kind: 'filling'; readonly choice: PaperChoice; readonly sheet: number }
  | {
      readonly kind: 'alive'
      readonly choice: PaperChoice
      readonly sheet: number
      readonly artwork: ScratchArtwork
    }

/** 무대에서 실제로 일어난 일. 하나하나가 아이의 손이나 시계가 만든 사건이다. */
export type ScratchEvent =
  | { readonly kind: 'confirm'; readonly choice: PaperChoice; readonly sheet: number }
  | { readonly kind: 'settled' }
  | { readonly kind: 'comeAlive'; readonly artwork: ScratchArtwork }
  | {
      readonly kind: 'nextPaper'
      readonly choice: PaperChoice
      readonly sheet: number
      readonly leaving: Leaving | null
    }
  | { readonly kind: 'pickBoard' }

/**
 * 다음 무대 — 순수 함수 하나 (§2.1의 전이 그대로).
 *
 * **일어날 수 없는 전이는 조용히 아무 일도 아니다.** 던지지도, 알리지도, 기록하지도
 * 않는다: 무실패 원칙은 코드 층위에도 적용된다 (CLAUDE.md 규칙 4 · `PlayFlow`와 같은
 * 규칙). 같은 값을 그대로 돌려주므로 React는 아무것도 다시 그리지 않는다 — 한 프레임에
 * 겹친 두 번의 탭이 여기서 하나로 접힌다.
 */
export function nextStage(stage: ScratchStage, event: ScratchEvent): ScratchStage {
  switch (event.kind) {
    case 'confirm':
      return stage.kind === 'subject'
        ? { kind: 'paper', choice: event.choice, sheet: event.sheet, leaving: null }
        : stage

    case 'settled':
      return stage.kind === 'paper'
        ? { kind: 'filling', choice: stage.choice, sheet: stage.sheet }
        : stage

    case 'comeAlive':
      return stage.kind === 'filling'
        ? {
            kind: 'alive',
            choice: stage.choice,
            sheet: stage.sheet,
            artwork: event.artwork,
          }
        : stage

    case 'nextPaper':
      return stage.kind === 'alive'
        ? {
            kind: 'paper',
            choice: event.choice,
            sheet: event.sheet,
            leaving: event.leaving,
          }
        : stage

    /* 아이가 칠하던 종이가 눈앞에서 사라지는 경로를 만들지 않는다 (§8.2). */
    case 'pickBoard':
      return stage.kind === 'alive' ? { kind: 'subject' } : stage
  }
}

/**
 * 이 그림이 살아나는 방식 (계약 10항 · `MOTION_PRESETS`).
 *
 * **도안이 프리셋을 자체 지정한다** (결정 025 / D-30 — 수영하는 공룡은 `swim`, §8.6 —
 * 프테라노돈은 `fly`). 카탈로그에 없는 값이면 테마 기본 동작이다.
 */
function motionOf(theme: ThemeSlug, variationKey: string): MotionPreset {
  return (
    findDesign(theme, variationKey)?.motion ??
    THEMES.find((one) => one.slug === theme)?.motion ??
    'bounce'
  )
}

export function ScratchFlow({ paused = false }: { paused?: boolean }) {
  const [stage, setStage] = useState<ScratchStage>({ kind: 'subject' })

  /**
   * 이 세션의 재생 목록 — 카테고리 블록을 이어붙인 줄 (§7.3 R1' · R2 · R7).
   *
   * 회전 값은 판이 서는 순간 한 번 읽고 세션 내내 그대로다 — S1의 노출 변주가 고정되는
   * 것과 같은 시점, 같은 이유다 (결정 025). 아이가 고르면 그 도안이 1번이고 그 블록이
   * 1번 블록이며(R4'), 보호자가 고르면 그것이 다음 블록의 머리다(R5').
   */
  const [list, setList] = useState<Playlist>(() => sessionPlaylist(currentRotation()))

  /**
   * 종이가 오는 동안 집힌 색 (§4.1 · §4.4 `arriving` 행 · D-64).
   *
   * 흐름이 드는 이유는 하나다: **패드가 종이보다 먼저 와 있기 때문**이다. S2의 패드 줄과
   * SF의 패드 줄은 같은 자리의 같은 물건이고, 종이가 앉는 순간 그 색이 그대로 이어져야
   * 아이가 집은 색이 첫 자국의 색이 된다. 그 뒤로는 보드가 자기 색을 든다 — 여기 남는
   * 값은 **다음 S2가 들고 설 색**일 뿐이다.
   */
  const [picked, setPicked] = useState<PadColour>(DEFAULT_PAD)

  /** 줄의 어디까지 왔는가. 렌더에 쓰이지 않으므로 상태가 아니다. */
  const cursor = useRef(0)

  /** 몇 번째 종이인가 — 보드의 `key`가 되어 새 종이를 빈 종이로 만든다 (결정 056). */
  const sheets = useRef(0)

  /** 지금 아이 앞에 있는 종이의 레코드 (§11.2). 고르는 판에서는 없다. */
  const record = useRef<string | null>(null)

  /**
   * 마지막으로 본 종이 (§11.2 갱신 시점).
   *
   * 렌더에 쓰이지 않으므로 ref다 — 자국 하나마다 화면을 다시 그리지 않고, 서랍도 매
   * 자국마다 열지 않는다. 무대가 걷히는 순간 이 값이 그대로 담긴다 (§9.3).
   */
  const latest = useRef<ScratchArtwork | null>(null)

  /** 공개는 한 번뿐인 사건이라 서랍도 한 번만 연다 (§11.2 갱신 시점 — 공개). */
  const saved = useRef(false)

  const send = (event: ScratchEvent) => setStage((current) => nextStage(current, event))

  /**
   * 새 종이 = 새 레코드. 앞 장의 것을 하나도 물려받지 않는다 (결정 056).
   *
   * **색도 그렇다.** 새 종이는 첫 자리(빨강)로 시작한다 — 앞 장의 색을 물려주는 것이
   * 더 친절해 보이지만, 그러면 어느 색으로 시작하는지가 아이가 기억하지 못하는 앞 장의
   * 일에 달리게 된다. 언제나 같은 자리에서 시작하는 쪽이 예측 가능하고(D-54 · 결정 024),
   * 다른 색이 갖고 싶으면 패드는 이미 종이보다 먼저 와 있다 (§4.1).
   */
  const freshPaper = () => {
    record.current = null
    latest.current = null
    saved.current = false
    setPicked(DEFAULT_PAD)
    sheets.current += 1
    return sheets.current
  }

  /*
   * 시계가 어디서 끝나든 그 시점까지가 담긴다 (§9.3).
   *
   * `ended`는 페이지가 판정하고(결정 037), 그 판정의 결과가 이 상자의 언마운트다 — 그래서
   * 만료를 여기서 다시 세지 않아도 마지막 종이가 서랍에 들어간다. 벽시계를 읽지 않으므로
   * 시간 계산이 두 곳으로 갈라지지도 않는다. 정지는 언마운트가 아니라 커버라(§9.4) 여기
   * 걸리지 않는다.
   *
   * 담기는 것은 그리다 만 그대로다 — 공개하지 않고, 마저 칠하지도 않는다 (§9.3 SF 행).
   */
  useEffect(() => {
    return () => {
      const id = record.current
      const paper = latest.current
      if (id === null || paper === null) return

      drawingsStore.update(id, { scratch: paper })
    }
  }, [])

  /**
   * 보호자 코너의 열쇠 (§7.4 · §8.2).
   *
   * S5에서만 걸린다. 함수가 매 렌더 새로 만들어지면 코너가 매 렌더 다시 걸리므로
   * `useCallback`으로 붙들어 둔다 — 상태를 읽지 않는 순수한 신호라 갱신할 것도 없다.
   */
  const openBoard = useCallback(() => send({ kind: 'pickBoard' }), [])
  usePickBoardKey(stage.kind === 'alive' ? openBoard : null)

  return (
    /*
     * 정지 중에는 무대 위에서 도는 것이 전부 선다 (§9.4 / D-60). 커버는 이 상자 밖에
     * 있어(page.tsx) 커버 자신은 계속 살아 있다.
     */
    <div
      data-testid="play-flow"
      className={`flex min-h-0 w-full flex-1 flex-col ${paused ? 'play-paused' : ''}`}
    >
      {stage.kind === 'subject' ? (
        <SubjectBoards
          onConfirm={(theme, variationKey) => {
            /*
             * 두 갈래다 (§7.3).
             *
             * 세션 첫 확정은 아이의 것이라 **그 도안이 1번, 그 블록이 1번 블록**이고
             * (R4'), 종이를 이미 펼친 뒤의 확정은 보호자가 코너 열쇠로 연 판에서 온
             * 것이라 **다음 블록의 머리**가 된다 — 진행 중이던 블록의 잔여는 그 뒤로
             * 순서를 지킨 채 밀린다 (R5'). 어느 쪽이든 한 장도 잃지 않는다.
             *
             * 아직 자기 실루엣이 없는 소품 변주 카드는 줄에 없으므로, 그 카드를 고르면
             * 조용히 **그 소재 자신의 종이**로 내려앉는다 (자산 게이트 — `playlist.ts`).
             */
            const pulled =
              sheets.current === 0
                ? first(list, theme, variationKey)
                : nextBlock(list, cursor.current, theme, variationKey)

            setList(pulled)
            cursor.current = 0
            send({ kind: 'confirm', choice: paperAt(pulled, 0), sheet: freshPaper() })
          }}
        />
      ) : stage.kind === 'paper' ? (
        <PaperArrival
          paused={paused}
          /* 긁는 종이는 덮인 채로 내려온다 (§9 S2 행) — 앉은 그 면이 그대로 긁힌다. */
          covered={sceneArtOf(stage.choice.theme, stage.choice.variationKey) !== null}
          /* 재료가 종이보다 먼저 와 있다 — 여기서 집은 색이 이 종이의 첫 색이다 (§4.1). */
          tools={<PadRow picked={picked} onPick={setPicked} />}
          under={
            stage.leaving === null ? null : isSceneArtwork(stage.leaving.artwork) ? (
              /* 앞 종이가 장면이면 그 배경째로 아래에 남는다 (§8 · §7.2 전환 연출). */
              <AliveStill
                motion={stage.leaving.motion}
                scaled={false}
                backdrop={<ScenePaperStill artwork={stage.leaving.artwork} />}
              >
                <SceneHeroPiece artwork={stage.leaving.artwork} />
              </AliveStill>
            ) : (
              <AliveStill motion={stage.leaving.motion}>
                <ScratchArtworkLayers artwork={stage.leaving.artwork} />
              </AliveStill>
            )
          }
          onSettled={() => {
            /* 종이가 앉은 이 순간이 종이가 아이 앞에 놓인 순간이다 (§11.2 생성 시점).
               내려오는 중에 시계가 끝났다면 여기까지 오지 않는다 — 레코드도 없다. */
            if (record.current === null) {
              record.current = openPaper(stage.choice)
            }
            send({ kind: 'settled' })
          }}
        />
      ) : stage.kind === 'filling' ? (
        sceneArtOf(stage.choice.theme, stage.choice.variationKey) !== null ? (
          <SceneBoard
            /* 종이 한 장에 보드 하나 (결정 056). 새 종이는 덮인 채로 다시 태어난다. */
            key={stage.sheet}
            scene={sceneArtOf(stage.choice.theme, stage.choice.variationKey)!}
            theme={stage.choice.theme}
            variationKey={stage.choice.variationKey}
            /* 종이가 오는 동안 집은 색을 그대로 이어 든다 (§4.1 · C6). */
            initialColour={picked}
            paused={paused}
            onArtwork={keepPaper}
            onComeAlive={leavePaper}
          />
        ) : (
          <FillingBoard
            /* 종이 한 장에 보드 하나 (결정 056). 새 종이는 빈 상태로 다시 태어난다. */
            key={stage.sheet}
            /* 실루엣은 테마가 아니라 **도안**의 것이다 — 스테고는 스테고로 오려진다 (§10.1). */
            silhouette={silhouetteArtOf(stage.choice.theme, stage.choice.variationKey)}
            theme={stage.choice.theme}
            variationKey={stage.choice.variationKey}
            initialColour={picked}
            paused={paused}
            onArtwork={keepPaper}
            onComeAlive={leavePaper}
          />
        )
      ) : isSceneArtwork(stage.artwork) ? (
        <SceneAliveBoard
          artwork={stage.artwork}
          motion={motionOf(stage.choice.theme, stage.choice.variationKey)}
          paused={paused}
          onDrawAgain={() => turnPage(stage)}
          onNextPaper={() => turnPage(stage)}
        />
      ) : (
        <ScratchAliveBoard
          artwork={stage.artwork}
          motion={motionOf(stage.choice.theme, stage.choice.variationKey)}
          paused={paused}
          onDrawAgain={() => turnPage(stage)}
          onNextPaper={() => turnPage(stage)}
        />
      )}
    </div>
  )

  /**
   * 서랍에 종이 한 장을 놓는다 — 모드에 따라 두 문 중 하나로 (§2.3).
   *
   * 갈라지는 것은 `mode`와 장면 이름 하나뿐이고, 생성 시점도 세는 방식도 같다: 종이가
   * 아이 앞에 놓인 순간이 한 장이다 (§9 S6 행).
   */
  function openPaper(choice: PaperChoice): string {
    const motion = motionOf(choice.theme, choice.variationKey)
    const scene = sceneArtOf(choice.theme, choice.variationKey)

    return scene === null
      ? drawingsStore.openScratch(choice.theme, choice.variationKey, motion)
      : drawingsStore.openScene(
          choice.theme,
          choice.variationKey,
          motion,
          sceneSlugOf(scene),
        )
  }

  /**
   * 지금 종이의 모습 (§11.2 갱신 시점 · §2.3).
   *
   * **두 모드가 같은 자리에 담긴다.** 긁은 자국과 칠한 자국은 구조가 같고(§2.3 획 필드)
   * 뜻만 갈리므로, 서랍에 넣는 손도 하나면 된다 — 갈라 두면 한쪽만 고쳐진 날 한 모드의
   * 종이가 조용히 저장되지 않는다.
   */
  function keepPaper(artwork: ScratchArtwork) {
    latest.current = artwork

    /* 마무리(공개)도 갱신 시점이다 — 그 뒤로는 무대가 바뀔 때 담는다. */
    if (artwork.revealed && !saved.current && record.current !== null) {
      saved.current = true
      drawingsStore.update(record.current, { scratch: artwork })
    }
  }

  /** 종이가 문 밖으로 나간다 — 그 순간의 결정본이 서랍에 들어간다 (§11.2). */
  function leavePaper(artwork: ScratchArtwork) {
    if (record.current !== null) {
      drawingsStore.update(record.current, { stage: 'alive', scratch: artwork })
    }
    /* 결정본이 들어갔다 — 무대가 걷힐 때 같은 것을 한 번 더 밀지 않는다. */
    latest.current = null
    send({ kind: 'comeAlive', artwork })
  }

  /**
   * 다음 종이로 (§7.2 · §7.4).
   *
   * 아이의 「또 그리기」와 조용한 시계가 **같은 곳으로 간다** — 어느 쪽이든 잃는 것은
   * 보고 있던 애니메이션뿐이고 작품은 이미 서랍에 있다. 앞 그림은 걸어 나가지 않고
   * 새 종이 아래로 들어간다.
   */
  function turnPage(from: Extract<ScratchStage, { kind: 'alive' }>) {
    cursor.current += 1

    send({
      kind: 'nextPaper',
      choice: paperAt(list, cursor.current),
      sheet: freshPaper(),
      leaving: {
        artwork: from.artwork,
        motion: motionOf(from.choice.theme, from.choice.variationKey),
      },
    })
  }
}
