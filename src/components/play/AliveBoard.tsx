'use client'

import { useEffect, useRef, useState } from 'react'

import { CRAYON_WIDTH } from './crayonMarks'
import { PlayStage } from './PlayStage'
import { TracedLayer } from './TracedLayer'
import type { PaintedArtwork } from './PaintingBoard'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { crayonVar } from '@/lib/paint/palette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { MotionPreset } from '@/lib/subjects/themes'

/**
 * S5 살아나는 그림 — 한 화면 (play-loop §7 · §7.6).
 *
 * 아이의 질문은 "내가 만든 게 진짜야?"이고, 이 화면의 답은 **그 그림 그대로**다 (§1).
 * 무대에 오르는 것은 S4가 넘긴 세 겹 그대로이고 (§7.2 · §8.3), 바뀌는 것은 배경뿐이다:
 * 크림 종이가 손그림 무대가 된다. 예쁜 캐릭터로 바꾸지 않고, 색을 보정하지 않고, 선을
 * 다듬지 않고, 밖으로 나간 자국을 정리하지 않는다 — 앱이 그린 그림으로 교체하면 효과가
 * 사라진다 (PRD 4.7).
 *
 * 화면의 문구는 둘뿐이다: 스티커 뱃지 하나 "살아났다!"와 나가는 문의 이름 「또 그리기」
 * (§7.1 · §10.1). 점수도, 별도, 잘했다는 말도 없다.
 *
 * 상태는 §7.6 그대로다 — `arriving`(뱃지가 찍히는 0.8초, 도구 띠는 비어 있다) ·
 * `alive`(루프) · `reacting`(탭 반응이 루프 위에 겹친다). 실패 상태는 없다.
 */

/** 등장에서 아이 손에 넘어가기까지 (§7.6 `arriving`). 값은 `--play-alive-arriving`와 짝이다. */
export const ARRIVING_MS = 800

/**
 * 프리셋별 클래스 — 문자열을 붙여 만들지 않는다.
 *
 * Tailwind는 소스에 그대로 적힌 이름만 유틸리티로 내보내므로, `play-alive-travel-${motion}`
 * 같은 조립은 스타일이 없는 클래스가 된다. 다섯 개를 적어 두는 것이 그 계약이고, 여섯
 * 번째가 생기지 않는다는 계약(`MOTION_PRESETS`, §7.3)과도 여기서 맞물린다.
 */
const TRAVEL: Record<MotionPreset, string> = {
  walk: 'play-alive-travel-walk',
  run: 'play-alive-travel-run',
  swim: 'play-alive-travel-swim',
  fly: 'play-alive-travel-fly',
  bounce: 'play-alive-travel-bounce',
}

const STEP: Record<MotionPreset, string> = {
  walk: 'play-alive-step-walk',
  run: 'play-alive-step-run',
  swim: 'play-alive-step-swim',
  fly: 'play-alive-step-fly',
  bounce: 'play-alive-step-bounce',
}

/** 탭 반응, 프리셋당 하나. 무작위로 섞지 않는다 — 같은 원인은 같은 결과다 (§7.4). */
const ANSWER: Record<MotionPreset, string> = {
  walk: 'play-alive-react-walk',
  run: 'play-alive-react-run',
  swim: 'play-alive-react-swim',
  fly: 'play-alive-react-fly',
  bounce: 'play-alive-react-bounce',
}

/** 무대 배경 — 프리셋이 정한다 (§7.3 표). 배경은 정지한다. */
const BACKDROP: Record<MotionPreset, 'grass' | 'water' | 'cloud'> = {
  walk: 'grass',
  run: 'grass',
  swim: 'water',
  fly: 'cloud',
  bounce: 'grass',
}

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
  const { t } = useLocale()

  /**
   * 탭 반응의 번호 (§7.4 연타).
   *
   * 번호가 곧 반응의 정체성이다: 반응 중에 다시 탭하면 번호가 바뀌고, 바뀐 번호가 그
   * 겹을 갈아 끼우므로 애니메이션이 **처음부터 다시** 시작한다. 큐에 쌓이지도, 무시되지도
   * 않는다. 기본 루프는 이 겹 바깥에 있어 번호가 몇 번 바뀌든 끊기지 않는다.
   */
  const [answer, setAnswer] = useState(0)
  const [answering, setAnswering] = useState(false)

  /** 등장이 끝났는가 (§7.6). 그전에는 도구 띠가 비어 있다. */
  const [arrived, setArrived] = useState(false)

  /** 새 작품 = 새 S5. 뱃지도 문도 처음부터 (다른 화면의 종이 래치와 같은 논리). */
  const [paper, setPaper] = useState(painted)
  if (paper !== painted) {
    setPaper(painted)
    setArrived(false)
    setAnswering(false)
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setArrived(true), ARRIVING_MS)
    return () => window.clearTimeout(timer)
  }, [painted])

  /** 어느 작품에서 이미 나갔는가 — 작품이 곧 래치라 리셋할 것이 없다 (§7.5). */
  const left = useRef<PaintedArtwork | null>(null)

  const drawAgain = () => {
    if (left.current === painted) return
    left.current = painted
    onDrawAgain()
  }

  return (
    <PlayStage
      tools={
        /* 등장 중에는 비어 있고, 그다음부터는 문 하나 (§7.6). 자리는 언제나 있다 (§2.2). */
        arrived ? <DrawAgain label={t('alive.again')} onTap={drawAgain} /> : null
      }
    >
      <Backdrop kind={BACKDROP[motion]} />

      {/*
       * 판정 영역은 무대 전체다 (§7.4). 지연 0 — `pointerdown`에 걸려 있으므로 손가락이
       * 떨어지기를 기다리지 않는다.
       */}
      <div
        data-testid="alive-stage"
        className="play-alive-stage"
        onPointerDown={() => {
          setAnswer((count) => count + 1)
          setAnswering(true)
        }}
      >
        <div
          data-testid="alive-motion"
          className={`play-alive-layer ${TRAVEL[motion]}`}
          aria-hidden="true"
        >
          <div data-testid="alive-step" className={`play-alive-layer ${STEP[motion]}`}>
            {/*
             * 대답 한 겹 (§7.4). `key`가 바뀌면 애니메이션이 처음부터 다시 시작하고,
             * 끝났을 때는 클래스만 걷어 내므로 — `key`는 그대로다 — 작품이 다시 만들어
             * 지지 않는다. 그 사이에도 위 두 겹은 계속 돌고 있어서, 반응이 끝난 그림은
             * 루프가 데려다 놓은 자리에 그대로 있다.
             */}
            <div
              key={answer}
              data-testid="alive-answer"
              data-answer={answer}
              className={`play-alive-layer ${answering ? ANSWER[motion] : ''}`}
              onAnimationEnd={() => setAnswering(false)}
            >
              <Artwork painted={painted} />
            </div>
          </div>
        </div>
      </div>

      {/* 뱃지는 작품이 아니다 (§7.1) — 움직이는 겹 밖, 무대 모서리에 남는다. */}
      <p
        data-testid="alive-badge"
        className="play-alive-badge stamp-pop font-display text-3xl leading-none text-ink"
      >
        {t('alive.heading')}
      </p>
    </PlayStage>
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
    <div data-testid="alive-artwork" className="play-alive-artwork">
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
    </div>
  )
}

/**
 * 무대 선의 굵기 — 아이의 크레용보다 가늘다.
 *
 * 배경이 그림보다 굵으면 무대가 주인공이 된다. 무대 단위이므로 화면 크기와 무관하게
 * 같은 비례로 보인다 (§9의 좌표계와 같은 이유).
 */
const GROUND_WIDTH = CRAYON_WIDTH * 0.4

/**
 * 손그림 무대 (play-loop §7.3 표 · 톤앤매너 8장).
 *
 * 크림 하늘은 종이가 이미 그 색이고, 그 위에 삐뚤빼뚤한 선 몇 개가 얹힌다. 정지한다 —
 * 배경이 함께 움직이면 무엇이 움직이는지 알 수 없다 (§7.3 금지 표).
 *
 * 선의 모양은 자리표시자다. 손그림의 결과 굵기·흔들림·풀 포기의 수는 ui 라운드가 정한다.
 */
function Backdrop({ kind }: { kind: 'grass' | 'water' | 'cloud' }) {
  return (
    <svg
      data-testid="alive-backdrop"
      data-backdrop={kind}
      aria-hidden="true"
      viewBox={`0 0 ${STAGE_VIEWBOX.width} ${STAGE_VIEWBOX.height}`}
      className="play-stage-layer"
    >
      {kind === 'grass' ? (
        <g className="play-alive-grass" strokeWidth={GROUND_WIDTH}>
          {/*
           * 땅선 하나 — 자로 그은 것이 아니라 손으로 그은 선 (톤앤매너 9장).
           *
           * 높이는 무대에 오른 작품의 발끝이다: 자산의 가장 아래 획이 858, 크레용 굵기의
           * 절반을 더해 908, 여기에 §7의 배치(scale · ground)를 먹이면 848이 된다. 그래서
           * 그림이 선 위에 서고, 선 아래로 내려간 것은 아이가 여백에 그은 자국뿐이다.
           */}
          <path d="M 40 850 C 340 834 560 866 840 844 C 1060 828 1240 856 1360 842" />
          {/* 풀 포기 몇 — 무대를 채우지 않고 서너 군데에만 (과자극 방지, PRD 4.7). */}
          <path d="M 190 850 C 176 814 182 800 196 780" />
          <path d="M 232 852 C 240 820 236 804 226 784" />
          <path d="M 640 856 C 628 824 634 808 648 790" />
          <path d="M 1104 848 C 1116 816 1112 800 1100 780" />
        </g>
      ) : null}

      {kind === 'water' ? (
        <g className="play-alive-water" strokeWidth={GROUND_WIDTH}>
          <path d="M 60 620 C 220 590 320 650 480 620 C 640 590 740 650 900 620 C 1060 590 1200 650 1348 620" />
          <path d="M 60 748 C 220 718 320 778 480 748 C 640 718 740 778 900 748 C 1060 718 1200 778 1348 748" />
          <path d="M 60 876 C 220 846 320 906 480 876 C 640 846 740 906 900 876 C 1060 846 1200 906 1348 876" />
        </g>
      ) : null}

      {kind === 'cloud' ? (
        <g className="play-alive-cloud" strokeWidth={GROUND_WIDTH}>
          <path d="M 210 300 C 190 252 236 214 288 232 C 302 186 372 180 396 220 C 448 208 486 254 462 296 Z" />
          <path d="M 900 200 C 884 160 928 128 972 144 C 986 106 1046 102 1066 136 C 1110 126 1142 164 1122 200 Z" />
          <path d="M 620 780 C 604 742 646 712 688 728 C 702 692 758 688 778 720 C 820 710 850 746 830 780 Z" />
        </g>
      ) : null}
    </svg>
  )
}

/**
 * 「또 그리기」 (play-loop §7.5 · D-57).
 *
 * 도구 띠 가운데, 아이 타깃 규격, 단일 탭, 확인 없음. 「그만 보기」는 렌더링하지 않는다 —
 * 행선지가 같고, 아이의 단일 탭이 세션을 끊는 문은 만들지 않는다.
 *
 * 오탭 비용은 새 바퀴 하나뿐이다. 작품은 이미 그려졌고, 잃는 것은 보고 있던 애니메이션뿐.
 */
function DrawAgain({ label, onTap }: { label: string; onTap: () => void }) {
  return (
    <div className="flex h-full items-center justify-center">
      <button
        type="button"
        data-testid="draw-again"
        onClick={onTap}
        className="play-alive-again stamp-button bg-card font-display text-4xl leading-none text-ink"
      >
        {label}
      </button>
    </div>
  )
}
