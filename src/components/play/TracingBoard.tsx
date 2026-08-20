'use client'

import { useRef, useState } from 'react'

import { PlayStage } from './PlayStage'
import { StartArrow } from './StartArrow'
import { TracingGuide } from './TracingGuide'
import { TracingSurface, type TracedArtwork } from './TracingSurface'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import type { TracingArt } from '@/lib/subjects/tracing'

/**
 * S3 따라 그리기 — 한 화면 (play-loop §4 · §5.9).
 *
 * The stage holds the guide, the child's crayon and one arrow; the tool strip
 * holds one closed tin of crayons. That is the whole screen, and it has two
 * states — `guided`, with the arrow up, and `tracing`, without it — because the
 * arrow leaving is the only thing that ever changes about the furniture.
 *
 * 실패 상태가 없다 (§5.9). There is no stroke that cannot be drawn, no mark that
 * is refused, no progress being kept anywhere the child can see. Both ways out
 * lead to the same place, and neither of them asks first (결정 014 / D-06).
 */

/** 색칠로 나가는 두 길 — 도안이 온전해졌거나(§5.8), 아이가 통을 열었거나(§5.7). */
export type ToPaintReason = 'complete' | 'door'

export function TracingBoard({
  art,
  onToPaint,
  onArtwork,
  revealing = false,
}: {
  art: TracingArt
  /** 한 번만 불린다. 둘 다 일어나면 먼저 온 쪽이다 — 나가는 길은 하나뿐이다. */
  onToPaint: (reason: ToPaintReason) => void
  /**
   * S2에서 곧장 넘어왔는가 — 공개 연출을 달고 들어온다 (play-loop §3.3 / D-42).
   *
   * 가이드 획들은 **한 겹으로 함께** 떠오르고(스태거 금지 — 순서를 암시하면 §5.5를 연출이
   * 뒤집는다), 화살표는 그 뒤에 들어온다. 둘 다 CSS 애니메이션이라 새 시계가 생기지 않고,
   * 정지 커버가 내려오면 함께 선다 (§8.2).
   */
  revealing?: boolean
  /**
   * 종이가 바뀔 때마다 그 모습 (play-loop §8.3).
   *
   * S4는 같은 종이의 다음 장면이라(§2.2), 여기서 그린 것이 그대로 넘어가야 한다. The
   * parent keeps the last one and hands it to the colouring screen when `onToPaint`
   * arrives; the two are separate on purpose, so the way out of S3 stays one
   * signal with one meaning.
   */
  onArtwork?: (artwork: TracedArtwork) => void
}) {
  /*
   * 화살표가 올라와 있는가 = 아직 한 획도 없는가 (§5.4).
   *
   * State of the drawing rather than of the arrow, which is what makes the
   * pause-and-resume rule free: the cover comes off and the arrow is up again
   * exactly when there is still nothing on the paper (§8.2).
   */
  const [drawing, setDrawing] = useState(false)

  /** 새 종이 = 새 S3. 화살표는 다시 올라온다 (§8.4 — 종이 한 장이 작품 하나). */
  const [paper, setPaper] = useState(art)
  if (paper !== art) {
    setPaper(art)
    setDrawing(false)
  }

  /**
   * 어느 종이에서 이미 나갔는가.
   *
   * The latch is the sheet of paper rather than a flag, so it needs no clearing:
   * a new artwork is a new latch on its own. Two taps in one frame, or a tap
   * landing inside the finale, both fold into the one that arrived first.
   */
  const left = useRef<TracingArt | null>(null)

  const leave = (reason: ToPaintReason) => {
    if (left.current === art) return
    left.current = art
    onToPaint(reason)
  }

  return (
    <PlayStage tools={<CrayonTin onOpen={() => leave('door')} />}>
      {/* 한 겹이라 획마다 지연을 줄 자리가 없다 — 구조가 D-42를 지킨다. */}
      <div
        data-testid="guide-layer"
        className={`play-stage-layer ${revealing ? 'play-guide-reveal' : ''}`}
      >
        <TracingGuide art={art} />
      </div>

      <TracingSurface
        art={art}
        onDrawStart={() => setDrawing(true)}
        onPictureComplete={() => leave('complete')}
        onArtwork={onArtwork}
      />

      {/* 위에 놓이되 손을 가로채지 않는다 — 그림이기 때문이다 (§5.4). */}
      <div
        data-testid="arrow-layer"
        className={`play-stage-layer ${revealing ? 'play-arrow-enter' : ''}`}
      >
        <StartArrow art={art} visible={!drawing} />
      </div>
    </PlayStage>
  )
}

/**
 * 닫힌 크레용 통 — 완성 전에도 색칠로 갈 수 있는 문 (play-loop §5.7 · D-50).
 *
 * 물건 하나이지 여덟 자루가 아니다: a tin is one big target, so it can meet the
 * child-target size without turning the tool strip into S4's palette — and if
 * S3's strip looked like S4's, going to colour in would stop being an event.
 *
 * Single tap, no confirmation, and no way back (결정 014). What a mis-tap costs
 * is a line that was never drawn, never a line that was.
 */
function CrayonTin({ onOpen }: { onOpen: () => void }) {
  const { t } = useLocale()

  return (
    <div className="flex h-full items-center justify-end pe-6">
      <button
        type="button"
        data-testid="crayon-tin"
        onClick={onOpen}
        className="play-crayon-tin flex flex-col items-center justify-center gap-2 text-ink"
      >
        <ClosedTin />
        {/* 아이가 하는 일의 이름. 작게, 상시 — 화면이 하는 말이 아니다 (§10.1). */}
        <span className="font-display text-xl leading-none">{t('trace.toPaint')}</span>
      </button>
    </div>
  )
}

/**
 * 뚜껑이 덮인 통 하나. 색은 전부 기존 토큰이다 (결정 033).
 *
 * **누를 수 있는 물건으로** 다듬었다 (3라운드 ui). 앞의 그림은 크림 바탕에 크림 상자라
 * 종이에 인쇄된 그림으로 보였고, 이 화면에서 유일하게 손이 가는 물건이 그러면 곤란하다
 * (§2.1 — 손이 어디로 가든 무언가는 일어난다). 입체는 최소한이다: 블러 그림자가 아니라
 * 판 어긋난 오프셋 솔리드 하나(톤앤매너 6장), 몸통보다 넓은 뚜껑, 뚜껑과 몸통 사이의
 * 그늘 한 줄. 규격(아이 타깃)과 판정은 그대로다.
 */
function ClosedTin() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 78 56"
      className="h-28 w-36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* 통 몸통 — 손으로 그은 것처럼 살짝 기운 상자. */}
      <g transform="rotate(-2 39 28)">
        {/* 판 어긋남 — 같은 통이 잉크로 한 번 더 찍혀 아래에 깔린다 (톤앤매너 6장). */}
        <g strokeWidth="0" fill="var(--color-ink)" opacity="0.9">
          <path d="M11 21h56v26q0 4-4 4H15q-4 0-4-4z" />
          <path d="M8 11h62q3 0 3 3v7H5v-7q0-3 3-3z" />
        </g>

        <path d="M8 18h56v26q0 4-4 4H12q-4 0-4-4z" fill="var(--color-card)" />

        {/* 통에 그려진 크레용들 — 뚜껑은 닫혀 있고, 그림만 보인다. */}
        <g strokeWidth="0">
          <rect x="16" y="26" width="7" height="14" rx="2" fill="var(--color-crayon-red)" />
          <rect x="27" y="26" width="7" height="14" rx="2" fill="var(--color-crayon-yellow)" />
          <rect x="38" y="26" width="7" height="14" rx="2" fill="var(--color-crayon-green)" />
          <rect x="49" y="26" width="7" height="14" rx="2" fill="var(--color-crayon-blue)" />
        </g>

        {/* 뚜껑 밑의 그늘 한 줄 — 뚜껑이 몸통 위에 얹혀 있다는 표시. */}
        <path
          d="M8 20h56"
          strokeWidth="2"
          stroke="var(--color-ink)"
          strokeOpacity="0.18"
        />

        {/* 뚜껑 — 몸통보다 좌우로 넓어 손이 걸린다. */}
        <path d="M5 8h62q3 0 3 3v7H2v-7q0-3 3-3z" fill="var(--color-mustard)" />
        <path d="M8 18h56v26q0 4-4 4H12q-4 0-4-4z" />
      </g>
    </svg>
  )
}
