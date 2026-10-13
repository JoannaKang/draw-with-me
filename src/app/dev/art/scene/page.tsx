import { PlayStage } from '@/components/play/PlayStage'
import { SceneLines } from '@/components/subjects/SceneLines'
import { TimerBar } from '@/components/session/TimerBar'
import { sceneSlugOf } from '@/lib/subjects/paperMode'
import { SCENES, sceneArtOf, type SceneArt } from '@/lib/subjects/sceneArt'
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
 *   `?slug=dinosaur`   장면 하나를 무대 비율로 크게. 기본값이다. 테마만 적으면 그 테마
 *                      자신의 도안(`plain`) 장면이고, 공룡 종 장면은 `?slug=dinosaur/stegosaurus`
 *                      처럼 도안까지 적는다 (결정 076 — 테마 하나에 장면이 여럿).
 *   `?slug=all`        모든 장면을 한 장에 늘어놓는다 — 나란히 서야 그림체가 한 앱으로
 *                      읽히는지 보인다 (§6.6).
 *   `?hero=off`        주인공을 빼고 배경만. **N1b의 짝 검수**다: 배경만 남겼을 때
 *                      가운데가 비어 보여야 주인공이 설 자리가 있었다는 뜻이고,
 *                      배경만으로도 꽉 차 보이면 밀도가 이미 과했다는 뜻이다.
 *
 * **덮개는 그리지 않는다.** 이 화면이 보는 것은 자산이지 놀이가 아니다 — 덮개·긁힘·색은
 * 긁기 화면(SR)의 몫이고, 그 화면은 여기서 검수한 **같은 선화 컴포넌트**를 그대로 든다
 * (`SceneLines`).
 *
 * 아이의 경로에서는 아무 데서도 이리로 오지 않는다.
 */

const only = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

const isTheme = (value: string | undefined): value is ThemeSlug =>
  THEMES.some((theme) => theme.slug === value)

/**
 * 장면의 열쇠는 테마가 아니라 **도안**이다 — 공룡은 장면이 넉 장이라(결정 076) 테마로 가르면
 * 넉 장이 한 마스크 id를 나눠 써 배경이 엉뚱한 주인공 모양으로 끊긴다 (N17).
 */
const idOf = (scene: SceneArt) => sceneSlugOf(scene).replace('/', '-')

function SceneSvg({ scene, hero }: { scene: SceneArt; hero: boolean }) {
  return (
    <svg
      data-testid={`scene-${idOf(scene)}`}
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="absolute inset-0 h-full w-full"
    >
      <SceneLines scene={scene} cutId={`scene-cut-${idOf(scene)}`} hero={hero} />
    </svg>
  )
}

function Board({ scenes, hero }: { scenes: readonly SceneArt[]; hero: boolean }) {
  return (
    <div className="relative z-10 grid min-h-dvh w-full grid-cols-2 gap-6 p-6">
      {scenes.map((scene) => (
        <div key={idOf(scene)} className="flex flex-col gap-1">
          <div
            className="play-stage-paper relative"
            style={{ aspectRatio: `${STAGE_VIEWBOX.width} / ${STAGE_VIEWBOX.height}` }}
          >
            <SceneSvg scene={scene} hero={hero} />
          </div>
          <p className="text-ink-soft text-center text-sm">
            {sceneSlugOf(scene)} · 배경 {scene.background.length}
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

  const [theme, variationKey] = (wanted ?? '').split('/')
  const scene = (isTheme(theme) ? sceneArtOf(theme, variationKey) : null) ?? SCENES[0]

  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />

      <PlayStage>
        <SceneSvg scene={scene} hero={hero} />
      </PlayStage>
    </div>
  )
}
