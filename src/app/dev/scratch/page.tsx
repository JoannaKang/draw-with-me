import { FillingBoard } from '@/components/play/FillingBoard'
import { TimerBar } from '@/components/session/TimerBar'
import { silhouetteArtFor } from '@/lib/subjects/silhouette'
import { THEMES, type ThemeSlug } from '@/lib/subjects/themes'

/**
 * SF 칠하기 한 화면, 세션 밖에서 (결정 016의 `/dev/probe`와 같은 자리 — 아무 데서도
 * 링크하지 않는다).
 *
 * `/dev/stage`는 단계 2의 한 바퀴를 그대로 두고, 여기는 **단계 1의 종이 한 장**을 연다:
 * 빈 종이와 색 패드 여섯, 실제로 칠하는 일, 그리고 임계에 닿는 순간의 드러남까지. 실기기에서
 * 애플펜슬로 붓 굵기·필압·패드 규격을 확인하고, 공개가 손 밑에서 어떻게 일어나는지를
 * 눈으로 보는 자리다.
 *
 *   `?theme=cat`        여덟 테마 중 하나 (기본 `dinosaur`) — 여덟 다 실작이다 (결정 063 후속)
 *   `?variation=hat`    이름표가 변주 이름을 부르는지 (기본은 테마 이름)
 *
 * 보호자 스트립은 진짜라서 무대에 남는 자리도 진짜 자리다 — 도구 띠 예산 안에 패드
 * 여섯이 실제로 들어가는지는 이 띠가 있어야 확인된다.
 */

const isTheme = (value: string | undefined): value is ThemeSlug =>
  THEMES.some((theme) => theme.slug === value)

const only = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

export default async function ScratchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const query = await searchParams
  const wanted = only(query.theme)
  const theme: ThemeSlug = isTheme(wanted) ? wanted : 'dinosaur'
  const variation = only(query.variation) ?? null

  return (
    /* 본 플로우와 같은 제스처 잠금 (4라운드 A) — 손날이 여백을 스크롤로 끌면
       칠하던 획이 `pointercancel`로 끊긴다. */
    <div className="play-no-pan relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />
      <FillingBoard
        silhouette={silhouetteArtFor(theme)}
        theme={theme}
        variationKey={variation}
      />
    </div>
  )
}
