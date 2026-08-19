import { PlayStage } from '@/components/play/PlayStage'
import { TracingGuide } from '@/components/play/TracingGuide'
import { TimerBar } from '@/components/session/TimerBar'
import { CRAYON_COLOURS, crayonVar } from '@/lib/paint/palette'
import { colouringArtFor, tracingArtFor } from '@/lib/subjects/artRegistry'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import { THEMES, type ThemeSlug } from '@/lib/subjects/themes'

/**
 * 자산 검수대 — 여덟 테마의 두 레이어를 한 화면에 겹쳐 본다 (결정 016의 자리).
 *
 * `?theme=cat` 처럼 슬러그를 붙여 테마를 바꾼다. 아이의 경로에서는 아무 데서도 이리로
 * 오지 않고, 오갈 문구도 없다 — 여기 있는 것은 종이와 그 위의 도안뿐이다.
 *
 * 무대는 놀이 루프의 그것 그대로다(보호자 스트립 · 중립 띠 · 도구 띠). 자산이 무대 안에
 * 들어오는지, 밴드가 잘리지 않는지는 같은 세로 예산 위에서만 확인할 수 있다 (결정 039).
 *
 * 색칠 칸은 크레용 여덟 색을 순서대로 입혀 반투명하게 깔았다. 아이가 볼 화면이 아니라
 * **칸의 경계를 눈으로 재는 화면**이므로 색은 서로 구분되기만 하면 되고, 기본색을 정하지
 * 않는다는 요구 5와도 부딪히지 않는다 — 여기서 무엇이 무슨 색인지는 자산이 아니라 나열
 * 순서가 정한다.
 */

const isTheme = (value: string | undefined): value is ThemeSlug =>
  THEMES.some((theme) => theme.slug === value)

export default async function ArtPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const asked = (await searchParams).theme
  const wanted = Array.isArray(asked) ? asked[0] : asked
  const theme: ThemeSlug = isTheme(wanted) ? wanted : 'dinosaur'

  const tracing = tracingArtFor(theme)
  const colouring = colouringArtFor(theme)

  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />

      <PlayStage>
        <svg
          data-testid={`colouring-regions-${theme}`}
          aria-hidden="true"
          viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
          className="absolute inset-0 h-full w-full opacity-45"
        >
          {colouring.regions.map((region, index) => (
            <path
              key={region.slug}
              d={region.d}
              style={{ fill: crayonVar(CRAYON_COLOURS[index % CRAYON_COLOURS.length]) }}
            />
          ))}
        </svg>

        <div className="absolute inset-0">
          <TracingGuide art={tracing} />
        </div>
      </PlayStage>
    </div>
  )
}
