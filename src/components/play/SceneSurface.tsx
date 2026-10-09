'use client'

import { useId } from 'react'

import { MarkLayer } from './FillingSurface'
import { SceneLines } from '@/components/subjects/SceneLines'
import { useBrushMarks, type ScratchMark } from '@/lib/play/useBrushMarks'
import { heroShapeOf } from '@/lib/scene/heroShape'
import type { PadColour } from '@/lib/paint/palette'
import type { SceneArt } from '@/lib/subjects/sceneArt'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * SR 긁기 표면 — 종이 위의 세 겹 (scene-reveal §3.1 · §4).
 *
 * ```
 *   ③ 덮개        짙은 잉크 한 겹. 불투명. 아이가 긁으면 그 자리만 벗겨진다
 *   ② 장면 선화   같은 잉크의 선. 덮개 위에 인쇄되어 있어 긁혀도 남는다
 *   ① 색 층       아이가 긁을 때 쥔 색. 긁은 자리에 그 색이 깔린다
 *   ⓪ 종이        크림. 안 긁은 자리도, 마무리로 열린 자리도 종이색
 * ```
 *
 * **마스크가 없다.** 초안은 "긁힘 마스크"를 만들어 선화를 정·역으로 나눠 클리핑하는
 * 구조였는데, 세 겹을 순서대로 쌓기만 하면 같은 그림이 나오고 **획이 몇 백 개가 되어도
 * 마스크를 다시 만들 일이 없다**:
 *
 *   · 덮개는 무대를 통째로 덮은 면 하나다 (F1·F2).
 *   · 아이의 자국은 그 위에 불투명하게 얹힌다 — 자국이 곧 "긁힌 자리"다.
 *   · 선화는 **덮개와 같은 잉크**라(§3.1 · Q4) 덮개 위에서는 보이지 않고, 아이의 색
 *     위에서만 선으로 남는다. 미리보기가 규칙이 아니라 **물리로** 불가능하다 (F5).
 *
 * 그래서 매 프레임 늘어나는 것은 자국 목록 하나뿐이고, 덮개와 선화는 종이가 놓인 뒤로
 * 한 번도 다시 계산되지 않는다 (같은 자산, 같은 좌표, 같은 굵기).
 *
 * 손과 붓은 `useBrushMarks`가 든다 — 칠하기 표면(SF)과 **같은 한 벌**이다 (§4.2 "붓
 * 규격을 그대로 물려받는다"). 팜 리젝션(결정 041 · 074) · 새 포인터 요구(결정 051) · 무대 밖
 * 끊김이 그대로 따라온다.
 *
 * **연출이 없다.** 긁는 동안 반짝이·펄스·파티클을 얹지 않는다 (§4.2 마지막 · §4.4).
 */

/** 주인공 위 잔여 덮개가 어디까지 왔는가 (§5.2). */
export type HeroOpening = 'covered' | 'opening' | 'open'

/**
 * 덮개가 남기는 종이 테두리 — 무대 안쪽 5단위 (§4.3 F2).
 *
 * 덮개가 *종이 위에 덮인 한 겹*임을 물리로 알리는 유일한 신호다. 이 테두리가 없으면
 * 덮개는 종이 자체의 색이 되고, 벗겨질 물건으로 보이지 않는다.
 */
const PAPER_EDGE = 5

/**
 * 삭아 드는 획의 최대 굵기 (§5.2).
 *
 * 주인공 마무리는 경계에 놓인 획이 **안쪽으로** 굵어지는 일이다(형상에 clip되어 있으므로
 * 바깥으로는 자란 자리가 보이지 않는다). 형상 안의 어떤 점도 경계에서 이 절반보다 멀지
 * 않으면 다 자란 획이 안쪽을 남김없이 덮는데, 주인공은 무대 높이의 절반 남짓이라
 * (N3) 안쪽 가장 깊은 점도 경계에서 400단위를 넘지 않는다.
 *
 * 무대 대각선(2147)만큼 크게 잡아 두면 확실하지만, 그 굵기의 획은 래스터라이저가
 * 이음매마다 뾰족한 조각으로 갈라 놓는다 — 실기 확인에서 열린 자리가 빗살 무늬로
 * 나왔다. 넉넉하면서 렌더가 견디는 자리가 여기다.
 */
const FINISH_REACH = 1200

/**
 * 종이 위의 세 겹 — 그리기만 (§3.1).
 *
 * 손을 받지 않는 순수한 겹이라 두 화면이 함께 쓴다: 긁는 종이(`SceneSurface`)와 S5에
 * 남는 종이(`SceneAliveBoard`)는 **같은 그림**이어야 하고(§8 "SR과 같은 그림이다"),
 * 그러려면 겹의 순서와 좌표가 한 곳에서 나와야 한다.
 */
export function ScenePaperLayers({
  ids,
  scene,
  marks,
  hero,
  heroLines = true,
}: {
  /** 이 종이의 clip id 접두사 — 한 화면에 종이가 둘 있어도 섞이지 않게. */
  ids: string
  scene: SceneArt
  marks: readonly ScratchMark[]
  hero: HeroOpening
  /**
   * 주인공 선화를 함께 그리는가.
   *
   * S5에서는 끈다 — 주인공은 아이의 색과 함께 **일어나서** 따로 움직이고, 종이에는
   * 그가 서 있던 자리(열린 종이색과 아이가 칠한 색)만 남는다 (§8).
   */
  heroLines?: boolean
}) {
  return (
    <>
      <defs>
        {/*
         * 덮개가 덮은 자리 — 종이 테두리 안쪽 (F2).
         *
         * 선화도 여기서 잘린다. 지평선처럼 무대를 가로지르는 선은 40단위 블리드가 있어
         * (L5) 자르지 않으면 테두리 위에 잉크가 비치고, 그것은 **덮개 아래가 비치는**
         * 것이다 (F5).
         */}
        <clipPath id={`${ids}-paper`}>
          <rect
            x={PAPER_EDGE}
            y={PAPER_EDGE}
            width={STAGE_VIEWBOX.width - 2 * PAPER_EDGE}
            height={STAGE_VIEWBOX.height - 2 * PAPER_EDGE}
          />
        </clipPath>

        {/* 주인공 형상 — 마무리가 여는 자리는 정확히 여기까지다 (§5.2 범위). */}
        {hero === 'covered' ? null : (
          <clipPath id={`${ids}-hero`}>
            <path d={heroShapeOf(scene)} />
          </clipPath>
        )}
      </defs>

      <g clipPath={`url(#${ids}-paper)`}>
        <rect
          data-testid="scene-cover"
          x={PAPER_EDGE}
          y={PAPER_EDGE}
          width={STAGE_VIEWBOX.width - 2 * PAPER_EDGE}
          height={STAGE_VIEWBOX.height - 2 * PAPER_EDGE}
          fill="var(--color-outline-ink)"
        />

        {/*
         * 주인공 마무리 (§5.2) — 경계에서 안쪽으로 삭아 든다.
         *
         * 열리는 자리는 **종이색**이다: 앱이 색을 칠한 자리는 이 설계에 없고, 그림을
         * 성립시키는 것은 선화다 (PRD 4.7). 아이의 색 **아래**에 있으므로 이미 긁어 둔
         * 자리를 덮지 않는다 — 마무리는 여는 동작이지 칠하는 동작이 아니다.
         */}
        {hero === 'covered' ? null : (
          <g clipPath={`url(#${ids}-hero)`}>
            <path
              data-testid="scene-hero-finish"
              className={hero === 'opening' ? 'play-scene-finish' : undefined}
              d={heroShapeOf(scene)}
              /* 다 열린 뒤에는 면 하나다 — 자라던 획이 남긴 이음매가 보이지 않게. */
              fill={hero === 'open' ? 'var(--color-card)' : 'none'}
              stroke="var(--color-card)"
              strokeWidth={FINISH_REACH}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>

      {/*
       * 아이가 긁은 자리 — 자국은 전부 보존된다 (§4.2 덧긁기 · PRD 4.7).
       *
       * 종이 테두리에서 자르지 않는다: 자르는 것은 덮개와 선화이지 **아이가 남긴
       * 것**이 아니다. 무대 밖은 종이 자신이 잘라 낸다 (`play-stage-paper`).
       */}
      <MarkLayer testId="scene-marks" marks={marks} />

      {/* 선화 — 덮개와 같은 잉크라 긁힌 자리에서만 보인다 (§3.1). */}
      <g data-testid="scene-lines" clipPath={`url(#${ids}-paper)`}>
        <SceneLines scene={scene} cutId={`${ids}-cut`} hero={heroLines} cut />
      </g>
    </>
  )
}

export function SceneSurface({
  colour,
  scene,
  hero,
  onSweep,
  onMarks,
}: {
  /** 지금 집혀 있는 패드. 이 자국의 색이다 — 획별 색이다 (C3). */
  colour: PadColour
  /** 이 종이의 장면 — 선화 한 장 (§6). */
  scene: SceneArt
  /** 주인공 마무리의 국면 (§5.2). 아이의 긁기는 어느 국면에서도 막히지 않는다. */
  hero: HeroOpening
  /** 붓이 이만큼 지나갔다 — 집계에게 (§5.1). */
  onSweep?: (from: StagePoint, to: StagePoint, radius: number) => void
  /** 종이 위 자국 전부 — 바뀔 때마다 (§2.3 획 필드). */
  onMarks?: (marks: readonly ScratchMark[]) => void
}) {
  const { marks, handlers } = useBrushMarks({ colour, onSweep, onMarks })

  /** clip id 접두사 — 표면마다 달라야 두 종이가 한 화면에 있어도 섞이지 않는다. */
  const ids = useId()

  return (
    <svg
      data-testid="scene-surface"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-tracing-surface"
      {...handlers}
    >
      <ScenePaperLayers ids={ids} scene={scene} marks={marks} hero={hero} />
    </svg>
  )
}
