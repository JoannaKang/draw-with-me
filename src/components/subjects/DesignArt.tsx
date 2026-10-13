import { FILL_OPACITY, THEME_TINT } from './ThemeArt'
import {
  IDENTITY_WIDTH,
  OUTLINE_WIDTH,
  silhouetteArtOf,
} from '@/lib/subjects/silhouette'
import type { ThemeSlug } from '@/lib/subjects/themes'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * 한 도안의 카드 그림 (scratch-loop §8.4).
 *
 * **새로 그린 그림이 아니다** — 종이 위에서 드러날 바로 그 실루엣과 윤곽을, 옅은 한
 * 톤으로 미리 보여 줄 뿐이다. 카드가 곧 약속이 되려면(R8) 카드의 그림과 도착하는
 * 종이의 그림이 같은 자산이어야 한다: 다른 그림을 카드에 두면 아이가 고른 것과 오는
 * 것이 갈라지고, 그 어긋남은 두 살에게 설명할 방법이 없다.
 *
 * 그래서 종도 소품도 여기서 저절로 갈라진다 — 실루엣 해석은 `silhouetteArtOf` 한 곳의
 * 일이고(§10.1), 스테고 카드에는 스테고가 선다.
 *
 * 칠은 테마의 한 톤을 옅게(P3). 진하게 깔면 "이미 칠해진 그림"이 되어 아이가 칠할 자리를
 * 뺏는다 — 카드는 예시가 아니라 가리킬 것이다.
 */
export function DesignArt({
  theme,
  variationKey,
}: {
  theme: ThemeSlug
  variationKey: string
}) {
  const art = silhouetteArtOf(theme, variationKey)
  const minor = new Set(art.minorOutlines ?? [])

  return (
    <svg
      data-testid={`design-art-${theme}-${variationKey}`}
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="h-full w-full"
    >
      <path
        d={art.silhouette}
        fill={THEME_TINT[theme]}
        fillOpacity={FILL_OPACITY}
        stroke="none"
      />
      {/* 경계와 정체성 획은 아이 화면과 같은 규약으로 갈라 긋는다 (결정 058) — 카드에서만
          균일한 굵기로 그으면 얼굴 디테일이 뭉쳐 다른 그림이 된다. */}
      <g
        fill="none"
        stroke="var(--color-outline-ink)"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* 카드는 작은 렌더다 — 발가락·손가락 고리(`minorOutlines`)는 건너뛴다. 이 굵기에서
            고리가 잉크 얼룩이 되고, 종을 지는 획은 그 밖에 다 있다 (ui 시각 검증). */}
        {art.outlines.map((d, index) =>
          minor.has(index) ? null : (
            <path key={d} d={d} strokeWidth={index === 0 ? OUTLINE_WIDTH : IDENTITY_WIDTH} />
          ),
        )}
      </g>

      {/* 채운 점도 카드에 온다 — 눈이 빠진 얼굴은 다른 그림이다 (결정 067). */}
      <g fill="var(--color-outline-ink)" stroke="none">
        {/* 채운 경로가 점보다 먼저 — 결정 076의 눈과 콧구멍. 반사광 구멍이 살도록 짝수-홀수. */}
        {(art.fills ?? []).map((d, index) => (
          <path key={`fill-${index}`} d={d} fillRule="evenodd" />
        ))}
        {(art.dots ?? []).map((dot, index) => (
          <circle key={index} cx={dot.cx} cy={dot.cy} r={dot.r} />
        ))}
      </g>
    </svg>
  )
}
