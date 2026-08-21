'use client'

import type { MouseEvent as ReactMouseEvent } from 'react'

import { useLocale } from '@/lib/i18n/LocaleProvider'
import {
  PAD_COLOURS,
  crayonNameAltKey,
  crayonNameKey,
  crayonVar,
  type PadColour,
} from '@/lib/paint/palette'

/**
 * 색 패드 여섯과 그 위 한 줄 (scratch-loop §5.3 · §5.4 · 결정 052).
 *
 * 크레용 스틱을 버리고 원형 패드로 바꾼 자리다(인사이트 4). 스틱은 길이 20vmin에 폭
 * 8vmin이었고, **조준 난이도를 지배하는 것은 언제나 짧은 쪽**이다 — 두 살은 그 폭을
 * 맞히지 못했다. 패드는 모든 방향으로 18vmin이고, 여섯이 한 줄에 들어간다.
 *
 * 활성화는 `pointerdown`이다(§3.1 규칙 1). 펜은 접촉 중 미세하게 움직이고 그러면
 * 브라우저가 `click`을 늦게 내거나 내지 않는다 — 아이에게 그것은 "눌렀는데 아무 일도
 * 없었다"이고, 그 뒤에 오는 것은 더 세게 누르기·연타·포기다. `pointerType`은 가리지
 * 않는다(규칙 2): 팜 리젝션은 그리는 표면에만 걸린다.
 *
 * 그래도 `<button>`이고 키보드 경로가 열려 있다(§3.1 접근성 단서). 포인터가 낸 click은
 * `detail ≥ 1`로 따라오므로 접고, 키보드가 낸 click(`detail 0`)만 통과시킨다 — 한 번
 * 누른 것이 두 번 실행되지 않는다.
 *
 * 이름 한 줄은 **조작 요소의 이름**이지 화면이 하는 말이 아니다(§5.1). 그래서 지금 쥔
 * 색만, 패드 줄 바로 위에, 상시 선다.
 */
export function PadRow({
  picked,
  onPick,
}: {
  picked: PadColour
  onPick: (colour: PadColour) => void
}) {
  const { t } = useLocale()

  /** 포인터가 이미 처리한 조작인가 — 키보드의 click만 남긴다. */
  const fromKeyboard = (event: ReactMouseEvent<HTMLButtonElement>) => event.detail === 0

  return (
    <div className="flex h-full flex-col items-center justify-end gap-1 pb-2">
      <p data-testid="pad-colour-name" className="font-display text-2xl leading-none text-ink">
        <span>{t(crayonNameKey(picked))}</span>
        <span className="text-ink-soft"> · </span>
        <span className="text-ink-soft">{t(crayonNameAltKey(picked))}</span>
      </p>

      <div className="play-pad-tin">
        <div
          data-testid="pad-row"
          className="play-pad-row flex w-full items-end justify-center"
        >
          {PAD_COLOURS.map((colour) => (
            <button
              key={colour}
              type="button"
              data-testid={`pad-${colour}`}
              data-colour={colour}
              aria-pressed={colour === picked}
              aria-label={t(crayonNameKey(colour))}
              onPointerDown={() => onPick(colour)}
              onClick={(event) => {
                if (fromKeyboard(event)) onPick(colour)
              }}
              className="play-pad-slot flex flex-1 items-end justify-center"
            >
              <PadBlob colour={colour} picked={colour === picked} />
            </button>
          ))}
        </div>

        {/* 받침의 앞턱. 그림일 뿐이라 손을 받지 않는다 — 탭은 그 아래 칸이 받는다. */}
        <span aria-hidden="true" className="play-pad-lip" />
      </div>
    </div>
  )
}

/**
 * 패드 하나 — 손그림 원 (§5.3 형태 · 톤앤매너 3장).
 *
 * 완벽한 정원이 아니다. `<circle>` 하나면 끝날 일에 베지어 네 개를 쓰는 이유가 그것이다:
 * 이 앱의 물건은 손으로 그린 것처럼 보여야 하고, 정원은 인쇄된 물건이다.
 *
 * 집힌 패드에는 손그림 링이 하나 둘린다. 솟는 것과 링, 둘 다 그림이다 — 두 살은 글자를
 * 읽지 않으므로 어느 색을 쥐었는지는 그림으로 보여야 한다(§5.3 선택 표시).
 */
function PadBlob({ colour, picked }: { colour: PadColour; picked: boolean }) {
  return (
    <svg
      data-testid={`pad-blob-${colour}`}
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={`play-pad-blob ${picked ? 'play-pad-picked' : ''}`}
    >
      {picked ? (
        <path
          data-testid={`pad-ring-${colour}`}
          className="play-pad-ring"
          d="M 50 4 C 76 6 95 26 96 51 C 95 75 74 96 50 95 C 25 96 5 74 4 50 C 6 24 26 5 50 4 Z"
        />
      ) : null}

      <path
        className="play-pad-body"
        fill={crayonVar(colour)}
        d="M 50 15 C 69 16 85 32 85 51 C 84 69 68 86 50 85 C 31 86 16 68 15 50 C 16 31 32 14 50 15 Z"
      />
    </svg>
  )
}
