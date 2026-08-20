import { PropArt } from '@/components/subjects/PropArt'
import { ThemeArt } from '@/components/subjects/ThemeArt'
import { THEMES } from '@/lib/subjects/themes'
import { PROP_KINDS } from '@/lib/subjects/variations'

/**
 * 카드 그림 검수대 — 여덟 테마 그림과 스물다섯 소품을 한 장에 늘어놓는다.
 *
 * `/dev/art`가 무대 위의 두 레이어(따라 그리기·색칠)를 보는 자리라면, 여기는 **카드에
 * 실리는 그림**을 보는 자리다. S1a 타일과 S1b 변주 카드에 흩어져 있는 그림들을 한 번에
 * 놓고 봐야 선 굵기·크기·톤이 여덟(그리고 스물다섯) 사이에서 어긋나는 것이 보인다.
 *
 * 아이의 경로에서는 아무 데서도 이리로 오지 않고, 오갈 문구도 없다. 상자 크기는 카드가
 * 주는 크기 그대로다 — 타일은 96px, 소품은 그 절반 칸(§6.7).
 */
export default function ArtSheetPage() {
  return (
    <div className="relative z-10 flex min-h-dvh w-full flex-col gap-8 p-8">
      <div className="flex flex-wrap gap-4">
        {THEMES.map((theme) => (
          <span
            key={theme.slug}
            className="paper-card flex h-24 w-24 items-center justify-center p-1"
          >
            <ThemeArt slug={theme.slug} />
          </span>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        {PROP_KINDS.map((kind) => (
          <span
            key={kind}
            className="paper-card relative flex h-24 w-24 items-center justify-center"
          >
            <span className="absolute right-0 bottom-0 h-1/2 w-1/2">
              <PropArt kind={kind} />
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
