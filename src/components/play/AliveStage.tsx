'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import { CRAYON_WIDTH } from './crayonMarks'
import { PlayStage } from './PlayStage'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'
import type { MotionPreset } from '@/lib/subjects/themes'

/**
 * S5 살아나는 그림 — 무대와 몸짓 (play-loop §7 · scratch-loop §7.1).
 *
 * **두 단계가 이 무대를 함께 쓴다** (scratch-loop §2.3 공유물 · 인사이트 3). 갈라지는
 * 것은 무대에 오르는 겹뿐이고 — 단계 2는 세 겹(도안 선 / 자유 궤적 / 색칠), 단계 1은
 * 두 겹(아이의 채움 / 윤곽) — 등장·프리셋·탭 반응·뱃지·「또 그리기」·감속 예외는 전부
 * 같다. 그래서 그 전부가 여기 한 곳에 있고, 두 보드는 `children`만 다르다.
 *
 * 아이의 질문은 "내가 만든 게 진짜야?"이고, 이 무대의 답은 **그 그림 그대로**다: 예쁜
 * 캐릭터로 바꾸지 않고, 색을 보정하지 않고, 선을 다듬지 않고, 밖으로 나간 자국을
 * 정리하지 않는다 (PRD 4.7).
 *
 * 화면의 문구는 둘뿐이다: 스티커 뱃지 하나 "살아났다!"와 나가는 문의 이름 「또 그리기」
 * (§7.1 · §10.1). 점수도, 별도, 잘했다는 말도 없다.
 *
 * 상태는 §7.6 그대로다 — `arriving`(뱃지가 찍히는 0.8초, 도구 띠는 비어 있다) ·
 * `alive`(루프) · `reacting`(탭 반응이 루프 위에 겹친다). 실패 상태는 없다.
 */

/** 등장에서 아이 손에 넘어가기까지 (§7.6). 값은 `--play-alive-arriving`와 짝이다. */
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

export function AliveStage({
  paper,
  motion,
  onDrawAgain,
  onTap,
  overlay,
  backdrop,
  scaled = true,
  children,
}: {
  /**
   * 지금 무대에 선 종이의 정체 (결정 044).
   *
   * 값이 바뀌면 새 작품이다 — 뱃지도 문도 처음부터이고, 나가는 문의 래치도 그 종이의
   * 것으로 갈린다. 무엇이 담겨 있는지는 이 무대가 알 바가 아니라 타입이 `unknown`이다.
   */
  paper: unknown
  /** 이 그림이 살아나는 방식. 테마·변주가 정해 두었다 (계약 10항 · `MOTION_PRESETS`). */
  motion: MotionPreset
  /** 「또 그리기」를 톡 쳤다 — 한 종이에 한 번만 (§7.5). */
  onDrawAgain: () => void
  /**
   * 아이가 무대를 톡 쳤다 (§7.4).
   *
   * 반응 자체는 이 무대가 한다. 이 신호는 **아이가 아직 놀고 있다**는 사실이 필요한
   * 쪽을 위한 것이다 — 단계 1의 조용한 시계가 여기서 되감긴다 (scratch-loop §7.2).
   */
  onTap?: () => void
  /**
   * 무대에 남는 것 — 움직이는 겹 **밖**이다 (§6.4 · §7.1).
   *
   * 단계 1의 소재 이름표가 여기 선다. 작품과 함께 움직이지 않는다: 이름표는 그림의
   * 일부가 아니라 화면이 부르는 이름이고, 뱃지와 같은 처리다.
   */
  overlay?: ReactNode
  /**
   * 무대의 바닥 — 없으면 프리셋이 정한 손그림 무대다 (§7.3 표).
   *
   * **긁는 종이는 자기 배경을 데려온다** (scene-reveal §8): 아이가 칠한 하늘과 땅이
   * 이미 그 종이에 있으므로, 그 위에 풀밭을 한 장 더 깔면 무대가 둘이 된다. 그래서
   * 장면이 이 자리를 대신 채운다 — 배경이 사라지면 "내가 꺼낸 것"이 반쯤 없어진다.
   */
  backdrop?: ReactNode
  /**
   * 무대에 오르며 작아지는가 (`--play-alive-scale` · scene-reveal §8 축소 행).
   *
   * 축소는 **무대를 가득 채운 실루엣 작품**이 걸어 다닐 자리를 만들려던 장치다. 장면의
   * 주인공은 이미 무대의 15~20%(N3)라 돌 자리가 있고, 줄이면 제가 서 있던 배경과
   * 어긋난다.
   */
  scaled?: boolean
  /** 무대에 오르는 겹 — 단계마다 다른 유일한 것 (§7.1 · §11.1). */
  children: ReactNode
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
  const [standing, setStanding] = useState(paper)
  if (standing !== paper) {
    setStanding(paper)
    setArrived(false)
    setAnswering(false)
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setArrived(true), ARRIVING_MS)
    return () => window.clearTimeout(timer)
  }, [paper])

  /** 어느 작품에서 이미 나갔는가 — 작품이 곧 래치라 리셋할 것이 없다 (§7.5). */
  const left = useRef<unknown>(null)

  const drawAgain = () => {
    if (left.current === paper) return
    left.current = paper
    onDrawAgain()
  }

  return (
    <PlayStage
      tools={
        /* 등장 중에는 비어 있고, 그다음부터는 문 하나 (§7.6). 자리는 언제나 있다 (§2.2). */
        arrived ? <DrawAgain label={t('alive.again')} onTap={drawAgain} /> : null
      }
    >
      {backdrop === undefined ? <Backdrop kind={BACKDROP[motion]} /> : backdrop}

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
          onTap?.()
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
              {/* 겹이 몇이든 한 덩어리로 변형된다 (§7.1 · D-56 요구 3). */}
              <div
                data-testid="alive-artwork"
                className={scaled ? 'play-alive-artwork' : 'play-alive-artwork-asis'}
              >
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>

      {overlay}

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
 * 멈춰 선 무대 한 장 (scratch-loop §7.2 전환 연출).
 *
 * 살아난 그림이 무대를 **걸어 나가지 않는다** — 다음 종이가 위에서 내려와 덮을 뿐이다.
 * 덮이는 동안 아래에 남아 있는 것이 이것이고, 손도 받지 않고 여행하지도 않는다: 앞
 * 그림은 사라지는 것이 아니라 아래로 들어간다 (문구점의 종이가 쌓이는 물리).
 */
export function AliveStill({
  motion,
  backdrop,
  scaled = true,
  children,
}: {
  motion: MotionPreset
  /** 앞 종이가 자기 배경을 데려왔다면 그것 (scene-reveal §8). */
  backdrop?: ReactNode
  /** 장면의 주인공은 줄이지 않는다 (§8 축소 행). */
  scaled?: boolean
  children: ReactNode
}) {
  return (
    <>
      {backdrop === undefined ? <Backdrop kind={BACKDROP[motion]} /> : backdrop}
      <div
        data-testid="alive-still"
        aria-hidden="true"
        className={scaled ? 'play-alive-artwork' : 'play-alive-artwork-asis'}
      >
        {children}
      </div>
    </>
  )
}

/**
 * 무대 선의 굵기 — 아이의 크레용보다 가늘다.
 *
 * 배경이 그림보다 굵으면 무대가 주인공이 된다. 무대 단위이므로 화면 크기와 무관하게
 * 같은 비례로 보인다 (§9의 좌표계와 같은 이유).
 *
 * 0.4W는 굵었다 (3라운드 ui): 아이 획의 40%면 배경이 그림과 같은 무게로 읽히고, 실제로
 * 땅선이 굵은 밧줄로 보였다. 0.26W가 "손으로 그은 가는 선"의 자리다.
 */
const GROUND_WIDTH = CRAYON_WIDTH * 0.26

/** 풀 포기·잔물결처럼 땅선보다 한 단 더 가는 것들. */
const DETAIL_WIDTH = CRAYON_WIDTH * 0.2

/**
 * 손그림 무대 (play-loop §7.3 표 · 톤앤매너 8장).
 *
 * 크림 하늘은 종이가 이미 그 색이고, 그 위에 삐뚤빼뚤한 선 몇 개가 얹힌다. 정지한다 —
 * 배경이 함께 움직이면 무엇이 움직이는지 알 수 없다 (§7.3 금지 표).
 *
 * 손그림의 결(굵기·흔들림·수)은 3라운드 ui가 정했다. 공통 규칙 셋: 선은 아이의 크레용보다
 * **가늘고**, 같은 모양이 반복되지 않으며(정렬은 살짝 흐트러지게 — 톤앤매너 7장), 무대를
 * 채우지 않는다 (과자극 방지, PRD 4.7 — 풀 포기 서너 군데, 구름 셋, 물결 셋).
 *
 * 넓어진 무대(1400 → 1900)에 두 규칙으로 옮겼다 (4라운드). **가로지르는 선**(땅선·물결
 * 세 줄)은 x를 19/14배로 늘여 새 폭 끝까지 간다 — 무대를 건너는 것이 그 선의 일이고,
 * 흔들림의 주기가 그만큼 길어지는 것은 손으로 그은 선에서 보이지 않는다. **낱개 모티프**
 * (풀 포기·잔물결·구름)는 모양을 건드리지 않고 **자리만** 같은 비율로 벌렸다: 늘이면
 * 구름이 눌린 타원이 되고, 그대로 두면 넓은 무대 가운데에 몰려 선다.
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
        <g className="play-alive-grass">
          {/*
           * 땅선 하나 — 자로 그은 것이 아니라 손으로 그은 선 (톤앤매너 9장).
           *
           * 높이는 무대에 오른 작품의 발끝이다: 자산의 가장 아래 획이 858, 크레용 굵기의
           * 절반을 더해 908, 여기에 §7의 배치(scale · ground)를 먹이면 848이 된다. 그래서
           * 그림이 선 위에 서고, 선 아래로 내려간 것은 아이가 여백에 그은 자국뿐이다.
           */}
          <g strokeWidth={GROUND_WIDTH}>
            <path d="M 46 852 C 407 838 706 866 1031 848 C 1330 834 1601 860 1857 845" />
            {/* 두 번째 지나간 자국 — 끊겨 있어서 한 번에 그은 선이 아닌 것이 보인다. */}
            <path d="M 364 861 C 543 854 695 866 901 859" />
            <path d="M 1346 855 C 1506 850 1650 858 1772 853" />
          </g>

          {/* 풀 포기 셋과 홑잎 하나. 포기마다 잎 수와 기운 쪽이 다르다. */}
          <g strokeWidth={DETAIL_WIDTH}>
            <path d="M 217 851 C 203 806 197 782 183 756" />
            <path d="M 237 854 C 243 812 247 788 255 760" />
            <path d="M 259 851 C 273 818 283 800 303 782" />

            <path d="M 844 856 C 828 818 822 794 808 768" />
            <path d="M 868 857 C 878 820 884 796 894 770" />

            <path d="M 1479 848 C 1469 812 1463 790 1451 766" />
            <path d="M 1503 850 C 1515 816 1523 798 1541 778" />

            <path d="M 584 853 C 578 823 582 806 594 786" />
          </g>
        </g>
      ) : null}

      {kind === 'water' ? (
        <g className="play-alive-water">
          {/* 세 줄이 나란히 끝나지 않는다 — 물결은 줄 맞춰 오지 않는다. */}
          <g strokeWidth={GROUND_WIDTH}>
            <path d="M 125 612 C 290 578 434 644 608 608 C 763 576 896 634 1059 606" />
            <path d="M 695 748 C 869 714 1010 776 1189 744 C 1357 714 1509 766 1794 738" />
            <path d="M 90 876 C 269 842 418 902 597 870 C 779 840 939 900 1124 872 C 1289 848 1444 892 1607 868" />
          </g>

          {/* 잔물결 둘 — 큰 줄 사이에 하나씩, 짧게. */}
          <g strokeWidth={DETAIL_WIDTH}>
            <path d="M 404 688 C 458 678 498 700 554 689" />
            <path d="M 1284 824 C 1336 814 1372 834 1428 823" />
          </g>
        </g>
      ) : null}

      {kind === 'cloud' ? (
        <g className="play-alive-cloud" strokeWidth={GROUND_WIDTH}>
          {/*
           * 구름 셋 — 크기도 봉우리 수도 다르고, 밑면이 자로 그은 듯 평평하지 않다.
           * 나는 그림이 지나는 위쪽 한가운데는 비워 둔다 (§7.3 fly의 8자 궤적).
           */}
          <path d="M 266 278 C 234 270 228 224 264 213 C 269 174 326 158 354 187 C 386 166 434 189 431 226 C 464 237 463 276 427 284 C 372 294 315 292 266 278 Z" />
          <path d="M 1363 236 C 1327 224 1325 172 1365 162 C 1372 116 1439 100 1469 137 C 1509 114 1563 142 1558 186 C 1597 199 1591 244 1549 251 C 1477 263 1421 255 1363 236 Z" />
          <path d="M 214 794 C 193 787 192 757 219 751 C 223 727 263 716 283 739 C 306 727 335 745 330 769 C 353 778 348 802 321 806 C 279 812 248 804 214 794 Z" />
        </g>
      ) : null}
    </svg>
  )
}

/**
 * 「또 그리기」 (play-loop §7.5 · D-57 · scratch-loop §7.4).
 *
 * 도구 띠 가운데, 아이 타깃 규격, 단일 탭, 확인 없음. 「그만 보기」는 렌더링하지 않는다 —
 * 행선지가 같고, 아이의 단일 탭이 세션을 끊는 문은 만들지 않는다.
 *
 * 오탭 비용은 다음 종이 하나뿐이다. 작품은 이미 저장되어 있고, 잃는 것은 보고 있던
 * 애니메이션뿐 (scratch-loop §7.4 오탭 비용).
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
