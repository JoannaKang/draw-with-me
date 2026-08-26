import { PlayStage } from '@/components/play/PlayStage'
import { TimerBar } from '@/components/session/TimerBar'
import { SCENES, SCENE_WIDTHS, sceneArtOf, type SceneArt } from '@/lib/subjects/sceneArt'
import { silhouetteArtOf } from '@/lib/subjects/silhouette'
import { THEMES, type ThemeSlug } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 장면 검수대 — 단계 1 자산을 무대 비율 그대로 본다 (scene-reveal §6.9).
 *
 * `/dev/art/silhouette`이 단계 2 도안 하나를 보는 자리라면 여기는 **장면 한 장**의
 * 자리다. 계약 테스트가 붙들 수 없는 것들 — N1(주인공 단독 알아보임) · N1b(장면 안에서
 * 주인공을 먼저 가리키는가) · D2(겹침이 실제로 깊이로 읽히는가) · V1~V7(무섭지 않은가)
 * — 은 결국 사람이 눈으로 보는 수밖에 없고, 이 화면이 그 눈이 볼 그림이다.
 *
 *   `?slug=dinosaur`   장면 하나를 무대 비율로 크게. 기본값이다.
 *   `?slug=all`        여섯 장을 한 장에 늘어놓는다 — 여섯이 나란히 서야 그림체가
 *                      한 앱으로 읽히는지 보인다 (§6.6).
 *   `?hero=off`        주인공을 빼고 배경만. **N1b의 짝 검수**다: 배경만 남겼을 때
 *                      가운데가 비어 보여야 주인공이 설 자리가 있었다는 뜻이고,
 *                      배경만으로도 꽉 차 보이면 밀도가 이미 과했다는 뜻이다.
 *
 * **덮개는 그리지 않는다.** 이 화면이 보는 것은 자산이지 놀이가 아니다 — 긁기 화면(SR)의
 * 덮개·긁힘·색은 2단계 엔진의 몫이고, 그 엔진은 여기서 검수한 선화를 그대로 든다.
 *
 * 아이의 경로에서는 아무 데서도 이리로 오지 않는다.
 */

const only = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

const isTheme = (value: string | undefined): value is ThemeSlug =>
  THEMES.some((theme) => theme.slug === value)

/** 잘라내기 마스크의 부풀림 — 배경 선이 경계에 닿아 보이지 않을 만큼만 (§6.3 N17). */
const CUT_MARGIN = 6

/** 마스크는 무대 밖까지 덮는다 — 지평선의 블리드가 마스크 밖에서 되살아나지 않도록. */
const MASK_BLEED = 60

/**
 * 주인공 — 자산은 `silhouetteArt`의 것 그대로, 자리와 크기만 장면이 정한다 (§6.6).
 *
 * 굵기를 배율로 나누는 것이 이 컴포넌트의 전부다: 변환이 굵기에도 걸리므로, 나눠 두지
 * 않으면 축소한 주인공의 선이 함께 가늘어져 배경과 위계가 뒤집힌다.
 */
function Hero({ scene }: { scene: SceneArt }) {
  const art = silhouetteArtOf(scene.theme, scene.variationKey)
  const { scale, tx, ty } = scene.hero
  const [edge, ...identity] = art.outlines

  return (
    <g transform={`translate(${tx} ${ty}) scale(${scale})`}>
      <path d={edge} strokeWidth={SCENE_WIDTHS.heroEdge / scale} />
      {[...identity.map((d) => ({ d, width: SCENE_WIDTHS.heroDetail })), ...(scene.hero.extraStrokes ?? [])].map(
        (stroke) => (
          <path key={stroke.d} d={stroke.d} strokeWidth={stroke.width / scale} />
        ),
      )}
      <g fill="var(--color-outline-ink)" stroke="none">
        {[...(art.dots ?? []), ...(scene.hero.extraDots ?? [])].map((dot, index) => (
          <circle key={index} cx={dot.cx} cy={dot.cy} r={dot.r} />
        ))}
      </g>
    </g>
  )
}

/** 주인공을 검게 메운 마스크 — 이 자리에서 배경 선이 끊긴다 (N17). */
function HeroCut({ scene }: { scene: SceneArt }) {
  const art = silhouetteArtOf(scene.theme, scene.variationKey)
  const { scale, tx, ty } = scene.hero

  return (
    <g
      transform={`translate(${tx} ${ty}) scale(${scale})`}
      fill="#000"
      stroke="#000"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={art.silhouette} strokeWidth={(SCENE_WIDTHS.heroEdge + CUT_MARGIN) / scale} />
      {[
        ...art.outlines.slice(1).map((d) => ({ d, width: SCENE_WIDTHS.heroDetail })),
        ...(scene.hero.extraStrokes ?? []),
      ].map((stroke) => (
        <path
          key={stroke.d}
          d={stroke.d}
          fill="none"
          strokeWidth={(stroke.width + CUT_MARGIN) / scale}
        />
      ))}
    </g>
  )
}

function SceneSvg({ scene, hero }: { scene: SceneArt; hero: boolean }) {
  const cutId = `scene-cut-${scene.theme}`
  const behind = scene.background.filter((one) => one.layer !== 'near')
  const front = scene.background.filter((one) => one.layer === 'near')

  const group = (name: string, layer: string, strokes: SceneArt['background'][number]['strokes']) => (
    <g key={name} data-element={name} data-layer={layer}>
      {strokes.map((stroke, index) => (
        <path key={index} d={stroke.d} strokeWidth={stroke.width} />
      ))}
    </g>
  )

  return (
    <svg
      data-testid={`scene-${scene.theme}`}
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <mask
          id={cutId}
          maskUnits="userSpaceOnUse"
          x={-MASK_BLEED}
          y={-MASK_BLEED}
          width={STAGE_VIEWBOX.width + 2 * MASK_BLEED}
          height={STAGE_VIEWBOX.height + 2 * MASK_BLEED}
        >
          <rect
            x={-MASK_BLEED}
            y={-MASK_BLEED}
            width={STAGE_VIEWBOX.width + 2 * MASK_BLEED}
            height={STAGE_VIEWBOX.height + 2 * MASK_BLEED}
            fill="#fff"
          />
          {hero ? <HeroCut scene={scene} /> : null}
        </mask>
      </defs>

      <g
        fill="none"
        stroke="var(--color-outline-ink)"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g mask={`url(#${cutId})`}>
          {behind.map((one) => group(one.name, one.layer, one.strokes))}
        </g>
        {hero ? <Hero scene={scene} /> : null}
        {front.map((one) => group(one.name, one.layer, one.strokes))}
      </g>
    </svg>
  )
}

function Board({ scenes, hero }: { scenes: readonly SceneArt[]; hero: boolean }) {
  return (
    <div className="relative z-10 grid min-h-dvh w-full grid-cols-2 gap-6 p-6">
      {scenes.map((scene) => (
        <div key={scene.theme} className="flex flex-col gap-1">
          <div
            className="play-stage-paper relative"
            style={{ aspectRatio: `${STAGE_VIEWBOX.width} / ${STAGE_VIEWBOX.height}` }}
          >
            <SceneSvg scene={scene} hero={hero} />
          </div>
          <p className="text-ink-soft text-center text-sm">
            {scene.theme} · 배경 {scene.background.length}
          </p>
        </div>
      ))}
    </div>
  )
}

export default async function ScenePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const query = await searchParams
  const wanted = only(query.slug)
  const hero = only(query.hero) !== 'off'

  if (wanted === 'all') return <Board scenes={SCENES} hero={hero} />

  const scene = (isTheme(wanted) ? sceneArtOf(wanted) : null) ?? SCENES[0]

  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />

      <PlayStage>
        <SceneSvg scene={scene} hero={hero} />
      </PlayStage>
    </div>
  )
}
