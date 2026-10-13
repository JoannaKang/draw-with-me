import { PlayStage } from '@/components/play/PlayStage'
import { TimerBar } from '@/components/session/TimerBar'
import { CRAYON_COLOURS, crayonVar } from '@/lib/paint/palette'
import {
  IDENTITY_WIDTH,
  OUTLINE_WIDTH,
  silhouetteArtFor,
  type SilhouetteArt,
} from '@/lib/subjects/silhouette'
import {
  DINOSAUR_SPECIES,
  type DinosaurSpecies,
} from '@/lib/subjects/silhouetteArt'
import { GUIDE_WIDTH, STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import { THEMES, type ThemeSlug } from '@/lib/subjects/themes'

/**
 * 실루엣 검수대 — 단계 1 자산을 세 가지로 본다 (scratch-loop §10.4 A4).
 *
 * `/dev/art`가 단계 2의 두 레이어를 겹쳐 보는 자리라면 여기는 단계 1의 자리다.
 * A4가 기계에 맡기지 못한 것들 — R1(알아보임)·R2(자세)·R3(정체성 부위)·R7(내부 선) —
 * 은 결국 사람이 눈으로 보는 수밖에 없고, 그 눈이 무엇을 봐야 하는지가 세 모드다:
 *
 *   `?mode=outline`  윤곽만. **R1 검수 화면이다** — 색 없이 이것만 보고 이름이
 *                    나오지 않으면 자산을 고친다.
 *   `?mode=cutout`   오려내기 미리보기. 잡색 낙서 위에 실루엣 clip을 얹어, 공개
 *                    직후 무대가 어떻게 보이는지를 그대로 만든다 (§6.3).
 *   `?mode=fill`     실루엣 덩어리 + 윤곽. 형상 자체를 보는 기본 모드.
 *
 * `?theme=all`은 여덟을 한 장에 늘어놓는다 — 여덟이 나란히 서야 카테고리 판에 뜰 그림들이
 * 서로 구분되는지가 한눈에 보인다 (자리표시자 다섯은 결정 063 뒤 실작으로 교체됐다).
 *
 * **`?theme=dinos`는 공룡 블록 넉 장을 한 장에 늘어놓는다** (scratch-loop §8.6). R1은
 * 이 도안들에 두 가지를 요구한다 — 혼자 보고 이름이 나오는 것, 그리고 **나란히 놓았을
 * 때 서로 구분되는 것**. 뒤엣것은 한 장씩 봐서는 검수할 수 없으므로 자기 화면이
 * 필요하다. 종 하나만 크게 보려면 `?theme=stegosaurus` 처럼 종 이름을 그대로 쓴다.
 *
 * 아이의 경로에서는 아무 데서도 이리로 오지 않는다.
 */

const MODES = ['fill', 'outline', 'cutout'] as const
type Mode = (typeof MODES)[number]

/** 검수 대상 한 칸 — 테마든 종이든 여기서는 “이름 붙은 자산”일 뿐이다. */
type Subject = {
  readonly slug: string
  readonly art: SilhouetteArt
}

const themeSubject = (slug: ThemeSlug): Subject => ({
  slug,
  art: silhouetteArtFor(slug),
})

const speciesSubject = (slug: DinosaurSpecies): Subject => ({
  slug,
  art: DINOSAUR_SPECIES[slug],
})

/** 공룡 블록 회전 0 — 대표 + 종 셋 (§8.6). */
const DINOSAUR_BLOCK: readonly Subject[] = [
  themeSubject('dinosaur'),
  speciesSubject('stegosaurus'),
  speciesSubject('pteranodon'),
  speciesSubject('triceratops'),
]

const isTheme = (value: string | undefined): value is ThemeSlug =>
  THEMES.some((theme) => theme.slug === value)

const isSpecies = (value: string | undefined): value is DinosaurSpecies =>
  value !== undefined && Object.hasOwn(DINOSAUR_SPECIES, value)

const isMode = (value: string | undefined): value is Mode =>
  MODES.some((mode) => mode === value)

const only = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

/**
 * `?weight=0.7` — 프로덕션 굵기의 몇 배로 그을지 (결정 058의 `OUTLINE_WIDTH`·
 * `IDENTITY_WIDTH`에 곱해진다). 기본값 1이 곧 아이가 보는 화면이고, 배율을 두는 것은
 * 자산이 아니라 **렌더 결정**이 형상을 얼마나 잡아먹는지 눈으로 재기 위해서다.
 */
const readWeight = (value: string | undefined) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 2 ? parsed : 1
}

/**
 * 아이가 종이를 덮은 자국을 흉내 낸 낙서. 자산이 아니라 검수용 배경이므로 좌표를
 * 손으로 적어 두었다 — 무작위였다면 스크린샷 두 장이 서로 달라 비교가 안 된다.
 */
const SCRIBBLE: readonly string[] = [
  'M 120 180 C 520 120 980 240 1780 150',
  'M 140 340 C 620 420 1180 260 1760 360',
  'M 110 520 C 560 460 1120 600 1790 500',
  'M 150 700 C 640 780 1200 640 1770 720',
  'M 130 880 C 600 820 1140 940 1780 870',
  'M 320 90 C 260 400 400 700 300 930',
  'M 760 80 C 700 380 840 660 780 940',
  'M 1240 90 C 1180 400 1320 700 1260 930',
  'M 1620 80 C 1560 380 1700 660 1640 940',
]

function Scribble() {
  return (
    <g fill="none" strokeLinecap="round" strokeWidth={GUIDE_WIDTH * 1.6}>
      {SCRIBBLE.map((d, index) => (
        <path key={d} d={d} style={{ stroke: crayonVar(CRAYON_COLOURS[index % 6]) }} />
      ))}
    </g>
  )
}

/**
 * 검수대도 프로덕션과 **같은 규약으로** 긋는다 (결정 058).
 *
 * 균일한 한 굵기로 그어 보던 때는 여기서 괜찮아 보인 자산이 아이 화면에서 다르게 보였다 —
 * 경계와 정체성 획이 갈라져 있으니(50 · 30) 검수도 갈라져야 R1을 같은 그림 위에서 본다.
 * 잉크도 아이 화면의 것(`--color-outline-ink`)이다.
 */
function Outlines({ art, weight }: { art: SilhouetteArt; weight: number }) {
  return (
    <g
      fill="none"
      stroke="var(--color-outline-ink)"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art.outlines.map((d, index) => (
        <path
          key={d}
          d={d}
          strokeWidth={(index === 0 ? OUTLINE_WIDTH : IDENTITY_WIDTH) * weight}
        />
      ))}

      {/*
        채운 점 (결정 067) — 배율은 곱하지 않는다. `weight`가 재는 것은 "선 굵기가
        형상을 얼마나 잡아먹는가"이고, 점은 선이 아니라 자산이 크기를 적어 둔 도형이다.
      */}
      <g fill="var(--color-outline-ink)" stroke="none">
        {/* 채운 경로 (결정 076) — 점과 같은 이유로 배율을 곱하지 않는다. 반사광 구멍은 짝수-홀수. */}
        {(art.fills ?? []).map((d, index) => (
          <path key={`fill-${index}`} d={d} fillRule="evenodd" />
        ))}
        {(art.dots ?? []).map((dot, index) => (
          <circle key={index} cx={dot.cx} cy={dot.cy} r={dot.r} />
        ))}
      </g>
    </g>
  )
}

function SilhouetteSvg({
  slug,
  art,
  mode,
  weight,
}: {
  slug: string
  art: SilhouetteArt
  mode: Mode
  weight: number
}) {
  const clipId = `silhouette-clip-${slug}`

  return (
    <svg
      data-testid={`silhouette-${slug}-${mode}`}
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="absolute inset-0 h-full w-full"
    >
      {mode !== 'cutout' ? null : (
        <>
          <defs>
            <clipPath id={clipId}>
              <path d={art.silhouette} />
            </clipPath>
          </defs>
          {/* 실루엣 밖 — 지워지지 않고 한 겹 물러난다 (§6.3). */}
          <g opacity="0.22">
            <Scribble />
          </g>
          {/* 실루엣 안 — 아이가 칠한 색 그대로. 앱이 손댄 곳은 없다 (PRD 4.7). */}
          <g clipPath={`url(#${clipId})`}>
            <Scribble />
          </g>
        </>
      )}

      {mode !== 'fill' ? null : (
        <path d={art.silhouette} fill="var(--color-ink-soft)" fillOpacity="0.22" />
      )}

      <Outlines art={art} weight={weight} />
    </svg>
  )
}

function Caption({ subject, mode }: { subject: Subject; mode: Mode }) {
  return (
    <p className="text-ink-soft text-center text-sm">
      {subject.slug} · {mode}
    </p>
  )
}

function Board({
  subjects,
  mode,
  weight,
}: {
  subjects: readonly Subject[]
  mode: Mode
  weight: number
}) {
  return (
    <div className="relative z-10 grid min-h-dvh w-full grid-cols-2 gap-6 p-6">
      {subjects.map((subject) => (
        <div key={subject.slug} className="flex flex-col gap-1">
          <div
            className="play-stage-paper relative"
            style={{ aspectRatio: `${STAGE_VIEWBOX.width} / ${STAGE_VIEWBOX.height}` }}
          >
            <SilhouetteSvg
              slug={subject.slug}
              art={subject.art}
              mode={mode}
              weight={weight}
            />
          </div>
          <Caption subject={subject} mode={mode} />
        </div>
      ))}
    </div>
  )
}

export default async function SilhouettePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const query = await searchParams
  const wantedTheme = only(query.theme)
  const wantedMode = only(query.mode)

  const mode: Mode = isMode(wantedMode) ? wantedMode : 'fill'
  const weight = readWeight(only(query.weight))

  if (wantedTheme === 'all') {
    return (
      <Board
        subjects={THEMES.map((theme) => themeSubject(theme.slug))}
        mode={mode}
        weight={weight}
      />
    )
  }

  if (wantedTheme === 'dinos') {
    return <Board subjects={DINOSAUR_BLOCK} mode={mode} weight={weight} />
  }

  const subject = isSpecies(wantedTheme)
    ? speciesSubject(wantedTheme)
    : themeSubject(isTheme(wantedTheme) ? wantedTheme : 'dinosaur')

  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />

      <PlayStage>
        <SilhouetteSvg
          slug={subject.slug}
          art={subject.art}
          mode={mode}
          weight={weight}
        />
      </PlayStage>
    </div>
  )
}
