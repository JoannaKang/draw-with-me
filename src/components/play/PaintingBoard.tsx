'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { PaintingSurface, type PaintedMark } from './PaintingSurface'
import { PlayStage } from './PlayStage'
import { TracedLayer } from './TracedLayer'
import { TracingGuide } from './TracingGuide'
import type { TracedArtwork } from './TracingSurface'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import {
  CRAYON_COLOURS,
  DEFAULT_CRAYON,
  crayonNameAltKey,
  crayonNameKey,
  crayonVar,
  type CrayonColour,
} from '@/lib/paint/palette'
import { regionShapes } from '@/lib/paint/regions'
import type { ColouringArt } from '@/lib/subjects/colouring'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * S4 색칠 — 한 화면 (play-loop §6 · §6.8).
 *
 * 무대에는 S3에서 온 종이가 그대로 있고(§2.2), 도구 띠에는 크레용 여덟 자루가 있고,
 * 그 위 한 자리에 지금 쥔 색의 이름이 있다. That name is the whole message of the
 * screen (§6.1) — no heading, no instruction, no count of what is left.
 *
 * 상태는 둘뿐이다 (§6.8): `fresh` — 아직 아무 색도 없고 모서리도 없다; `painting` —
 * 첫 색이 칠해졌고 종이 오른쪽 위 모서리가 들려 있다. 그 사이를 넘는 것은 아이의 손이고,
 * 다음 화면으로 넘어가는 것도 아이의 손이다 (§6.7 — 자동 전이 없음).
 *
 * 없는 것들: 되돌리기, 지우개, 완료 조건, 진행 표시, 재촉. 있는 것은 칠하는 일뿐이다.
 */

/** 칠해진 영역 하나 — 무엇을, 무슨 색으로, 어디서부터 (§6.2). */
type Fill = {
  readonly slug: string
  readonly colour: CrayonColour
  /** 크레용이 닿은 자리 — 번짐이 여기서 바깥으로 자란다. */
  readonly at: StagePoint
  /** 번짐이 영역 끝까지 닿는 반경. */
  readonly reach: number
  /**
   * 이 영역이 몇 번째로 칠해졌는가.
   *
   * The number is the element's identity, not a score: a repaint mounts a new
   * circle so the bloom runs again from where the crayon landed this time
   * (§6.5 3행 — 덧칠은 다시 번진다). It is never shown to anyone.
   */
  readonly count: number
}

/** 칠해진 영역 하나, 작품으로서 — 어디를 무슨 색으로 (§8.3 겹 ③). */
export type PaintedFill = {
  readonly slug: string
  readonly colour: CrayonColour
}

/** 무대가 쓰는 값(닿은 자리·번짐 반지름·덧칠 횟수)은 작품에 남지 않는다. */
function asFills(fills: readonly Fill[]): readonly PaintedFill[] {
  return fills.map((fill) => ({ slug: fill.slug, colour: fill.colour }))
}

/**
 * S4가 S5에 넘기는 종이 한 장 (play-loop §7.2 · §8.3).
 *
 * S3 → S4가 `TracedArtwork` 하나로 건너간 것과 같은 계단이다 (결정 043). 세 겹이 전부
 * 여기 있고, S5는 이것을 다시 그리지 않는다 — 무대에 올리는 것은 이 자료 그대로다.
 */
export type PaintedArtwork = {
  /** 영역 path의 출처 — 채움이 어느 모양이었는지는 자산이 안다. */
  readonly colouring: ColouringArt
  /** 겹 ① 도안 선 + 겹 ②의 S3 몫. 빈 종이로 색칠만 했다면 없다. */
  readonly traced: TracedArtwork | null
  /** 겹 ③ 색칠. */
  readonly fills: readonly PaintedFill[]
  /** 겹 ②의 S4 몫 — 여백에 그은 자국. */
  readonly marks: readonly PaintedMark[]
}

export function PaintingBoard({
  colouring,
  traced,
  onComeAlive,
  onArtwork,
}: {
  colouring: ColouringArt
  /** S3에서 온 종이. 없으면 빈 종이에 색칠만 한다. */
  traced?: TracedArtwork | null
  /** 들린 모서리를 톡 쳤다 — 한 번만, 그 순간의 종이와 함께 (§6.7 · §8.3). */
  onComeAlive: (painted: PaintedArtwork) => void
  /**
   * 종이의 현재 모습 — 바뀔 때마다 (play-loop §8.3 겹 ②·③).
   *
   * `TracingSurface`의 `onArtwork`와 같은 자리의 같은 일이다: 시계는 색칠 중에도
   * 끝나고, 그때 저장되는 것은 **그 시점의 채움까지**다 (§8.1 S4 행). 부모는 이것을
   * ref에 쌓아 두었다가 무대가 걷힐 때 한 번 쓴다 — 채움마다 저장이 끼어들지 않는다.
   */
  onArtwork?: (painted: PaintedArtwork) => void
}) {
  const { t } = useLocale()

  /** 처음부터 한 자루가 집혀 있다 — 첫 자리, 언제나 (§6.6 1행 · D-54). */
  const [picked, setPicked] = useState<CrayonColour>(DEFAULT_CRAYON)
  const [fills, setFills] = useState<readonly Fill[]>([])

  const shapes = useMemo(() => regionShapes(colouring.regions), [colouring])

  /** 새 종이 = 새 S4. 칠한 것도 문도 새로 (결정 042의 종이 래치와 같은 논리). */
  const [paper, setPaper] = useState(colouring)
  if (paper !== colouring) {
    setPaper(colouring)
    setFills([])
  }

  /** 어느 종이에서 이미 나갔는가 — 종이가 곧 래치라 리셋할 것이 없다. */
  const left = useRef<ColouringArt | null>(null)

  /** 종이 위 자국 — 렌더에 쓰이지 않고 나갈 때 한 번 읽힌다 (S3의 `latest`와 같은 자리). */
  const marks = useRef<readonly PaintedMark[]>([])

  const comeAlive = () => {
    if (left.current === colouring) return
    left.current = colouring
    onComeAlive({
      colouring,
      traced: traced ?? null,
      fills: asFills(fills),
      marks: marks.current,
    })
  }

  /**
   * 지금 이 종이의 모습을 부모에게 (§8.3).
   *
   * `TracingSurface`와 같은 처리: 콜백은 ref에 담아, 부모가 매 렌더 새 함수를 넘겨도
   * 보고가 다시 돌지 않게 한다.
   */
  const report = useRef(onArtwork)
  useEffect(() => {
    report.current = onArtwork
  }, [onArtwork])

  /* 채움이 바뀔 때마다. 자국은 렌더를 만들지 않으므로 `onMarks` 쪽에서 따로 보고한다. */
  useEffect(() => {
    report.current?.({
      colouring,
      traced: traced ?? null,
      fills: asFills(fills),
      marks: marks.current,
    })
  }, [colouring, traced, fills])

  /**
   * 크레용이 영역에 닿았다 (§6.2 · §6.5).
   *
   * 같은 색이 다시 닿으면 아무 일도 없다 — 문구도, 흔들림도, 다시 번짐도 (§6.5 4행).
   * That is also what keeps a hand resting inside an area from re-blooming it
   * sample after sample: the state comes back unchanged and React does nothing.
   */
  const paint = (slug: string, at: StagePoint) => {
    const reach = shapes.find((shape) => shape.slug === slug)?.reach ?? 0

    setFills((current) => {
      const before = current.find((fill) => fill.slug === slug)
      if (before?.colour === picked) return current

      return [
        ...current.filter((fill) => fill.slug !== slug),
        { slug, colour: picked, at, reach, count: (before?.count ?? 0) + 1 },
      ]
    })
  }

  /** 모든 영역이 한 번 이상 칠해졌는가 — 모서리가 한 단 더 들리는 조건뿐이다 (§6.7). */
  const everyArea = fills.length >= colouring.regions.length

  return (
    <PlayStage
      tools={
        <Palette picked={picked} onPick={setPicked} />
      }
      /* 모서리 라벨은 종이 밖 여백에 선다 (§6.1 도면 · 결정 043). 무대 위 글자는 아이의
         그림을 덮는다 — 플랩은 종이 자신의 가장자리라 안에 남고, 이름만 밖으로 나온다. */
      overlay={
        fills.length === 0 ? null : (
          <CornerLabel onTap={comeAlive} label={t('paint.comeAlive')} />
        )
      }
    >
      {/* 색은 그림 아래로 간다 — 아이가 그은 선이 칠에 묻히지 않게 (PRD 4.7). */}
      <Blooms regions={colouring.regions} fills={fills} />

      {traced === null || traced === undefined ? null : (
        <>
          <div className="play-stage-layer">
            <TracingGuide art={traced.art} />
          </div>
          <TracedLayer artwork={traced} />
        </>
      )}

      <PaintingSurface
        shapes={shapes}
        colour={picked}
        onPaint={paint}
        onMarks={(made) => {
          marks.current = made
          report.current?.({
            colouring,
            traced: traced ?? null,
            fills: asFills(fills),
            marks: made,
          })
        }}
      />

      {/* 첫 색이 칠해진 뒤에만. 그전에는 문이 없다 (§6.7 · §6.8 `fresh`). */}
      {fills.length === 0 ? null : (
        <PaperCorner lifted={everyArea} onTap={comeAlive} label={t('paint.comeAlive')} />
      )}
    </PlayStage>
  )
}

/**
 * 채움 — 닿은 자리에서 번져 영역을 채운다 (play-loop §6.2 · D-51).
 *
 * 영역 path를 clipPath로 걸고 그 안에서 원 하나를 키운다. Growing a circle by
 * `transform: scale` rather than by its `r` attribute keeps the whole thing on the
 * compositor and off Safari's slower path for animated SVG geometry; the clip is
 * what makes it a filled area rather than a growing dot, and it is the asset's own
 * outline, so the colour lands a few units over the line exactly as §9.2 요구 4
 * asks.
 *
 * 손을 떼도 끝까지 채워진다 (§6.2 3항): the animation is on the element, not on the
 * pointer, and it holds its last frame — the fill that is left standing is the
 * settled colour, with nothing to swap in afterwards.
 */
function Blooms({
  regions,
  fills,
}: {
  regions: ColouringArt['regions']
  fills: readonly Fill[]
}) {
  const clip = useId()

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-stage-layer"
    >
      <defs>
        {regions.map((region) => (
          <clipPath key={region.slug} id={`${clip}-${region.slug}`}>
            <path d={region.d} />
          </clipPath>
        ))}
      </defs>

      {regions.map((region) => {
        const fill = fills.find((one) => one.slug === region.slug)
        if (fill === undefined) return null

        return (
          <g key={region.slug} clipPath={`url(#${clip}-${region.slug})`}>
            <circle
              // 덧칠은 새 원이다 — 같은 자리를 고쳐 칠하는 것이 아니라 다시 번진다.
              key={fill.count}
              data-testid="paint-fill"
              data-region={region.slug}
              data-fill-count={fill.count}
              className="play-paint-bloom"
              cx={fill.at.x}
              cy={fill.at.y}
              r={fill.reach}
              fill={crayonVar(fill.colour)}
            />
          </g>
        )
      })}
    </svg>
  )
}

/**
 * 크레용 여덟 자루와 그 위 한 줄 (play-loop §6.3 · §6.4).
 *
 * 가로 한 줄, 스크롤 없음, 전부 한눈에. The tap area of each crayon runs to the
 * midline between it and its neighbours — the sticks are narrow because eight of
 * them have to fit, but what a two-year-old aims at is the slot, not the stick
 * (결정 014의 관대한 판정).
 *
 * 집힌 자루만 통에서 한 단 위로 솟는다. 2세는 글자를 읽지 않으므로 어느 색을 쥐었는지는
 * 그림으로 보여야 하고, 이름은 그 위 한 자리에서 보호자가 읽어 준다 (§6.4).
 *
 * 통이 실제로 그려져 있다 (결정 043 ui 항목 4). 앞턱이 자루의 밑동을 덮으므로 잘린 자리가
 * 화면 아래 끝이 아니라 통의 턱이 되고, 그래서 여덟 자루는 "잘린 그림"이 아니라 "꽂혀
 * 있는 물건"으로 읽힌다. 턱은 줄 위에 겹쳐 놓여 도구 띠 예산을 더 쓰지 않는다 —
 * 200px 안에서 자루의 길이(= 아이 타깃 한 변)가 먼저다 (§2.2 · 결정 039).
 */
function Palette({
  picked,
  onPick,
}: {
  picked: CrayonColour
  onPick: (colour: CrayonColour) => void
}) {
  const { t } = useLocale()

  return (
    <div className="flex h-full flex-col items-center justify-end gap-1 pb-2">
      {/* 화면의 메시지 하나 — 지금 쥔 색의 이름 (§6.1 · §6.4). */}
      <p data-testid="paint-colour-name" className="font-display text-2xl leading-none text-ink">
        <span>{t(crayonNameKey(picked))}</span>
        <span className="text-ink-soft"> · </span>
        <span className="text-ink-soft">{t(crayonNameAltKey(picked))}</span>
      </p>

      <div className="play-palette-tin">
        <div className="play-palette-row flex w-full items-end justify-center">
          {CRAYON_COLOURS.map((colour) => (
            <button
              key={colour}
              type="button"
              data-testid={`crayon-${colour}`}
              aria-pressed={colour === picked}
              aria-label={t(crayonNameKey(colour))}
              onClick={() => onPick(colour)}
              className="play-crayon-slot flex flex-1 items-end justify-center"
            >
              <CrayonStick colour={colour} picked={colour === picked} />
            </button>
          ))}
        </div>

        {/* 통의 앞턱. 그림일 뿐이라 손을 받지 않는다 — 탭은 그 아래 칸이 받는다. */}
        <span aria-hidden="true" className="play-palette-lip" />
      </div>
    </div>
  )
}

/**
 * 통에서 솟은 크레용 한 자루. 색만 콘텐츠 토큰에서 오고 나머지는 잉크다.
 *
 * 왁스의 결 (3라운드 ui 질감 항목). 필터는 쓰지 않는다 — 여덟 자루에 걸린 필터는 그리는
 * 동안에도 살아 있고, 실기기 60fps가 이 항목의 상한이다. 대신 정지한 겹 둘이다: 왼쪽에
 * 종이색 한 줄(빛), 오른쪽에 잉크 한 줄(그늘). 자루가 납작한 색종이가 아니라 둥근 막대로
 * 보이는 데 필요한 최소한이고, 자루마다 다시 계산될 것이 없다.
 */
function CrayonStick({ colour, picked }: { colour: CrayonColour; picked: boolean }) {
  return (
    <svg
      data-testid={`crayon-stick-${colour}`}
      aria-hidden="true"
      viewBox="0 0 24 60"
      className={`play-crayon-stick ${picked ? 'play-crayon-picked' : ''}`}
      stroke="var(--color-ink)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <path d="M 12 2 L 21 17 H 3 Z" fill={crayonVar(colour)} />
      <path d="M 3 15 h 18 v 44 q 0 3 -3 3 H 6 q -3 0 -3 -3 z" fill={crayonVar(colour)} />

      {/* 빛과 그늘 — 획이 아니라 면이라 테두리를 갖지 않는다. */}
      <g strokeWidth="0">
        <path d="M 5.4 16 h 3.2 v 43 q 0 2 -1.6 2 H 5.4 z" fill="var(--color-card)" fillOpacity="0.3" />
        <path d="M 17 16 h 3 v 43 q 0 2 -2 2 h -1 z" fill="var(--color-ink)" fillOpacity="0.12" />
      </g>

      {/* 종이 띠 — 크레용을 크레용으로 만드는 것 하나. */}
      <path d="M 3 27 h 18 v 10 H 3 z" fill="var(--color-card)" fillOpacity="0.55" />
    </svg>
  )
}

/**
 * 들린 종이 모서리 — "움직여 봐!" (play-loop §6.7 · 결정 038 / D-55).
 *
 * 새 모티프가 아니라 무대 종이 자신의 가장자리다 (§2.4). 첫 색이 칠해진 뒤 나타나고,
 * 모든 영역이 한 번씩 칠해지면 한 단 더 들린다 — 그뿐이다. 자동 전이도, 진행 표시도,
 * 몇 개가 남았다는 말도 없다.
 *
 * "움직여 봐!"는 그림에게 하는 말이다. "다 했어요"는 2세가 하지 못하는 선언을 요구하고,
 * 이 아이가 못 하는 일을 탭 라벨로 두지 않는다는 규칙은 「말하기」를 택할 때 이미 섰다
 * (결정 030 / D-38).
 *
 * 이름은 종이 밖에 있다 (`CornerLabel`, 결정 043). 둘은 같은 문이고, 두 번 눌러도 한 번
 * 열린다 — 래치가 부모에 있다 (§6.7). 손이 어디로 가든 무언가는 일어난다 (§2.1).
 */
function PaperCorner({
  lifted,
  label,
  onTap,
}: {
  lifted: boolean
  label: string
  onTap: () => void
}) {
  return (
    <button
      type="button"
      data-testid="paper-corner"
      aria-label={label}
      onClick={onTap}
      className={`play-paper-corner ${lifted ? 'play-paper-corner-lifted' : ''}`}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100" className="w-full flex-1">
        {/*
         * 접힌 종이 (3라운드 ui). 앞의 그림은 테두리를 두른 빈 삼각형이라 "종이에 그린
         * 삼각형"이었다. 접힌 것으로 읽히려면 세 가지가 필요하다:
         *
         *   ① 뒷면 — 앞면과 다른 톤의 같은 종이색 (`--color-paper-back`).
         *   ② 접힌 선 하나 — 나머지 두 변은 종이 자신의 가장자리이므로 긋지 않는다.
         *      그어 두면 종이 위에 얹힌 삼각형이 되고, 종이의 모서리가 아니게 된다.
         *   ③ 접힌 자리의 그늘 — 뒷면이 앞면 **위에** 얹혀 있다는 유일한 표시.
         */}
        <path d="M 98 2 L 98 96 L 4 2 Z" fill="var(--color-paper-back)" />
        <path
          d="M 3 6 L 94 98"
          fill="none"
          stroke="var(--color-ink)"
          strokeOpacity="0.16"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 4 2 L 98 96"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}

/**
 * 모서리의 이름, 종이 밖 여백에 (play-loop §6.1 도면 · 결정 043).
 *
 * 조작 요소의 이름이지 화면이 하는 말이 아니다 (§10.1) — 그래서 작고, 상시 있고, 플랩과
 * 나란히 선다. 무대 위가 아닌 이유는 §7.2와 같다: 작품 위에 글자를 얹으면 그만큼 아이의
 * 그림이 가려진다.
 */
function CornerLabel({ label, onTap }: { label: string; onTap: () => void }) {
  return (
    <button
      type="button"
      data-testid="paper-corner-label"
      onClick={onTap}
      className="play-paper-corner-label font-display text-lg leading-none text-ink"
    >
      {label}
    </button>
  )
}
