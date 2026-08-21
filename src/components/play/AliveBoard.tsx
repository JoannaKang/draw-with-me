'use client'

import { AliveStage } from './AliveStage'
import { CRAYON_WIDTH } from './crayonMarks'
import { TracedLayer } from './TracedLayer'
import type { PaintedArtwork } from './PaintingBoard'
import { crayonVar } from '@/lib/paint/palette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { MotionPreset } from '@/lib/subjects/themes'

/**
 * S5 살아나는 그림 — **단계 2의 겹** (play-loop §7 · §7.2 · §8.3).
 *
 * 무대와 몸짓은 `AliveStage`가 든다 (두 단계 공유 — scratch-loop §7.1). 이 파일에 남는
 * 것은 단계 2가 무대에 올리는 것뿐이다: S4가 넘긴 **세 겹 그대로**. 예쁜 캐릭터로 바꾸지
 * 않고, 색을 보정하지 않고, 선을 다듬지 않고, 밖으로 나간 자국을 정리하지 않는다
 * (PRD 4.7).
 *
 * 단계 2가 휴면 중이어도 이 보드는 살아 있다 (scratch-loop §2.4 — 휴면은 삭제가 아니다).
 */

export { ARRIVING_MS } from './AliveStage'

export function AliveBoard({
  painted,
  motion,
  onDrawAgain,
}: {
  /** S4가 넘긴 종이 — 세 겹 그대로 (§8.3). */
  painted: PaintedArtwork
  /** 이 그림이 살아나는 방식. 테마가 정해 두었다 (계약 10항 · `MOTION_PRESETS`). */
  motion: MotionPreset
  /** 「또 그리기」를 톡 쳤다 — 한 번만 (§7.5). */
  onDrawAgain: () => void
}) {
  return (
    <AliveStage paper={painted} motion={motion} onDrawAgain={onDrawAgain}>
      <Artwork painted={painted} />
    </AliveStage>
  )
}

/**
 * 작품 세 겹, 한 덩어리 (play-loop §7.2 · §8.3).
 *
 * 순서는 S4에서와 같다 (결정 043): 색이 아래, 아이가 그은 선이 위. 색칠 레이어는 이제
 * 번지지 않는다 — 번짐은 칠하는 순간의 일이었고, 여기 있는 것은 앉은 색이다. 그 결과는
 * 마지막 프레임과 같은 그림이다.
 */
function Artwork({ painted }: { painted: PaintedArtwork }) {
  return (
    <>
      <svg
        data-testid="alive-fills"
        aria-hidden="true"
        viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
        className="play-stage-layer"
      >
        {painted.fills.map((fill) => {
          const region = painted.colouring.regions.find((one) => one.slug === fill.slug)
          if (region === undefined) return null

          return <path key={fill.slug} d={region.d} fill={crayonVar(fill.colour)} />
        })}
      </svg>

      {painted.traced === null ? null : <TracedLayer artwork={painted.traced} />}

      <svg
        data-testid="alive-marks"
        aria-hidden="true"
        viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
        className="play-stage-layer"
      >
        {painted.marks.map((mark, index) => (
          <path
            key={index}
            className="play-paint-mark"
            stroke={crayonVar(mark.colour)}
            strokeWidth={CRAYON_WIDTH}
            d={mark.d}
          />
        ))}
      </svg>
    </>
  )
}
