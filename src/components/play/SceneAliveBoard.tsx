'use client'

import { useId } from 'react'

import { AliveStage } from './AliveStage'
import { MarkLayer } from './FillingSurface'
import type { SceneArtwork } from './SceneBoard'
import { ScenePaperLayers } from './SceneSurface'
import { SubjectName } from './SubjectName'
import { SceneHero, SceneInk } from '@/components/subjects/SceneLines'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { useAutoNextPaper } from '@/lib/play/useAutoNextPaper'
import { heroShapeOf } from '@/lib/scene/heroShape'
import { subjectNameStem } from '@/lib/subjects/naming'
import type { MotionPreset } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * S5 살아나기 — **배경이 남는다** (scene-reveal §8).
 *
 * 엔진은 건드리지 않는다 (결정 044·049 · `AliveStage`). 바뀌는 것은 무대에 오르는
 * 것뿐이고, 그것이 둘로 갈린다:
 *
 *   · **남는 것** — 장면 그대로. 배경 선화 + 아이가 칠한 색 + 아직 덮인 자리 + 이름표.
 *     SR과 **같은 그림**이다: 배경이 사라지면 아이가 꺼낸 것이 반쯤 없어진다.
 *   · **움직이는 것** — 주인공 하나. 아이가 칠한 색과 주인공 선화가 한 덩어리로.
 *
 * 그래서 손그림 무대(풀밭·물결·구름)를 깔지 않고, `--play-alive-scale`도 적용하지
 * 않는다 (§8 축소 행): 주인공이 줄어들면 제가 서 있던 배경과 어긋나고, "아이가 칠한
 * 공룡이 아이가 칠한 하늘 아래로 화산 앞을 지나간다"가 성립하지 않는다.
 *
 * 나가는 두 시계는 채움 종이의 S5와 같은 한 벌이다 (`useAutoNextPaper` · §7.2).
 */

export function SceneAliveBoard({
  artwork,
  motion,
  paused = false,
  onDrawAgain,
  onNextPaper,
}: {
  /** SR이 넘긴 종이 — 장면과 자국 그대로 (§2.3). */
  artwork: SceneArtwork
  /** 이 그림이 살아나는 방식 (계약 10항 · `MOTION_PRESETS`). */
  motion: MotionPreset
  /** 커버 아래에서는 두 시계가 함께 멈춘다 (§9.4). */
  paused?: boolean
  /** 아이가 「또 그리기」를 톡 쳤다 — 다음 종이로 (§7.4). */
  onDrawAgain: () => void
  /** 두 시계가 다 지났다 — 다음 종이가 저절로 온다 (§7.2). */
  onNextPaper: () => void
}) {
  const { t } = useLocale()
  const stem = subjectNameStem(artwork.theme, artwork.variationKey)

  const clock = useAutoNextPaper({ paused, onNextPaper })

  return (
    <AliveStage
      paper={artwork}
      motion={motion}
      scaled={false}
      backdrop={<ScenePaperStill artwork={artwork} />}
      /* 아이가 아직 놀고 있다 — 조용한 시계를 처음으로 되감는다 (§7.2). */
      onTap={clock.playing}
      onDrawAgain={() => {
        clock.leave()
        onDrawAgain()
      }}
      overlay={<SubjectName label={t(`${stem}.name`)} alt={t(`${stem}.nameAlt`)} />}
    >
      <SceneHeroPiece artwork={artwork} />
    </AliveStage>
  )
}

/**
 * 무대에 남는 종이 — SR의 마지막 프레임 그대로, 주인공 선화만 빠진 (§8).
 *
 * 주인공은 일어나 걸어 나갔으므로 그의 선은 여기 없다. 대신 그가 서 있던 자리에는
 * **마무리가 열어 둔 종이색**과 아이가 거기 칠해 둔 색이 그대로 남는다 — 그림이 일어난
 * 자리이지 오려낸 구멍이 아니다.
 */
export function ScenePaperStill({ artwork }: { artwork: SceneArtwork }) {
  const ids = useId()

  return (
    <svg
      data-testid="scene-alive-paper"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-stage-layer"
    >
      <ScenePaperLayers
        ids={ids}
        scene={artwork.scene}
        marks={artwork.marks}
        hero={artwork.revealed ? 'open' : 'covered'}
        heroLines={false}
      />
    </svg>
  )
}

/**
 * 일어선 주인공 — 아이의 색 + 선화, 한 덩어리 (§8 움직이는 것).
 *
 * 세 겹이 종이에서와 같은 순서로 겹친다: 마무리가 연 종이색, 그 위에 아이가 칠한 색
 * (주인공 형상에 오려진다), 그 위에 선화. 종이 위에서 보던 그림이 그대로 일어선 것이라
 * 색 보정도 선 다듬기도 없다 (PRD 4.7).
 *
 * 형상 **밖**의 자국은 함께 오지 않는다 — 그것은 종이의 것이고 종이에 그대로 남아
 * 있다 (`ScenePaperStill`). 지워지는 자국은 하나도 없다.
 */
export function SceneHeroPiece({ artwork }: { artwork: SceneArtwork }) {
  const ids = useId()
  const shape = heroShapeOf(artwork.scene)

  return (
    <svg
      data-testid="scene-alive-hero"
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-stage-layer"
    >
      <defs>
        <clipPath id={`${ids}-hero`}>
          <path d={shape} />
        </clipPath>
      </defs>

      {/* 마무리가 연 자리 — 종이색이다. 앱이 색을 칠한 자리는 없다 (§5.2). */}
      <path d={shape} fill="var(--color-card)" stroke="none" />

      <MarkLayer testId="scene-alive-marks" marks={artwork.marks} clip={`${ids}-hero`} />

      <SceneInk>
        <SceneHero scene={artwork.scene} />
      </SceneInk>
    </svg>
  )
}
