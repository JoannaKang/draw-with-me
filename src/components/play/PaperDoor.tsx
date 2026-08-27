'use client'

import type { MouseEvent as ReactMouseEvent } from 'react'

/**
 * 들린 종이 모서리 — S5로 가는 문 (play-loop §6.7 · 결정 038 / D-55, scratch-loop §6.6).
 *
 * 새 모티프가 아니라 무대 종이 자신의 가장자리다. 두 단계가 같은 문을 쓴다: 단계 2는 첫
 * 색이 칠해진 뒤(§6.8 `painting`), 단계 1은 **공개 직후**(scratch-loop §6.6 — 등장 조건만
 * 개정) 나타나고, 어느 쪽도 자동으로 열리지 않는다.
 *
 * 플랩과 이름은 **한 문의 두 자리**다. 두 번 눌러도 한 번 열리고, 그 래치는 부모가 든다 —
 * 무엇이 문 밖으로 나가는지는 화면마다 다르기 때문이다.
 *
 * 활성화는 `pointerdown`이다 (scratch-loop §3.1 규칙 1 · §3.2 감사 5행). 펜은 접촉 중
 * 미세하게 움직이고, 그러면 브라우저가 `click`을 늦게 내거나 내지 않는다 — 아이에게 그것은
 * "눌렀는데 아무 일도 없었다"이고 그 뒤에 오는 것은 더 세게 누르기·연타·포기다. 그래도
 * `<button>`이고 키보드 경로가 열려 있다: 포인터가 낸 click은 `detail ≥ 1`로 따라오므로
 * 접고, 키보드가 낸 click(`detail 0`)만 통과시킨다 (`PadRow`와 같은 처리).
 */

/** 포인터가 이미 처리한 조작인가 — 키보드의 click만 남긴다. */
const fromKeyboard = (event: ReactMouseEvent<HTMLButtonElement>) => event.detail === 0

/**
 * 접힌 모서리 (3라운드 ui).
 *
 * 앞의 그림은 테두리를 두른 빈 삼각형이라 "종이에 그린 삼각형"이었다. 접힌 것으로 읽히려면
 * 세 가지가 필요하다:
 *
 *   ① 뒷면 — 앞면과 다른 톤의 같은 종이색 (`--color-paper-back`).
 *   ② 접힌 선 하나 — 나머지 두 변은 종이 자신의 가장자리이므로 긋지 않는다. 그어 두면
 *      종이 위에 얹힌 삼각형이 되고, 종이의 모서리가 아니게 된다.
 *   ③ 접힌 자리의 그늘 — 뒷면이 앞면 **위에** 얹혀 있다는 유일한 표시.
 */
export function PaperCorner({
  lifted,
  label,
  onTap,
  flapOnly = false,
}: {
  /** 한 단 더 들려 있는가 — 방금 한 행동에 대한 반응이지 재촉이 아니다. */
  lifted: boolean
  label: string
  onTap: () => void
  /**
   * 탭 타깃을 **접힌 그림 자체로** 좁히는가 (scene-reveal §5.5 · 오너 실기기 관찰 2).
   *
   * 문이 뜬 뒤에도 손이 계속 종이 위에 있는 화면 — 긁는 종이(SR) — 에서 켠다. 사각 타깃은
   * 오른쪽 위 한 뭉치를 통째로 삼켜서, 아이가 그 자리를 긁으면 종이가 반응하지 않거나
   * 종이가 통째로 넘어가 버렸다. 잘려 나간 자리의 포인터는 그 아래 종이가 받는다.
   *
   * 칠하는 종이(SF·S4)는 그대로다: 그 화면들의 문은 아이가 손을 놓은 뒤에 눌리고, 타깃이
   * 넓을수록 좋다 (play-loop §6.7 "판정은 시각 경계보다 넓게").
   */
  flapOnly?: boolean
}) {
  return (
    <button
      type="button"
      data-testid="paper-corner"
      aria-label={label}
      onPointerDown={onTap}
      onClick={(event) => {
        if (fromKeyboard(event)) onTap()
      }}
      className={`play-paper-corner ${lifted ? 'play-paper-corner-lifted' : ''} ${
        flapOnly ? 'play-paper-corner-flap' : ''
      }`}
    >
      {/* 그림은 손을 받지 않는다 — 받는 것은 버튼 자신이다 (§5.5). */}
      <svg aria-hidden="true" viewBox="0 0 100 100" className="w-full flex-1 pointer-events-none">
        <path d="M 98 2 L 98 96 L 4 2 Z" fill="var(--color-paper-back)" />
        <path
          d="M 3 6 L 94 98"
          fill="none"
          stroke="var(--color-ink)"
          strokeOpacity="0.16"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 4 2 L 98 96"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}

/**
 * 모서리의 이름, 플랩 바로 아래에 (play-loop §6.7 "모서리 옆에 작게 상시 노출").
 *
 * 조작 요소의 이름이지 화면이 하는 말이 아니다 — 그래서 작고, 상시 있고, 플랩과 나란히
 * 선다. 자리는 종이 안, 자산이 닿지 않는 오른쪽 띠다 (4라운드 · 결정 050): 작품을 한
 * 픽셀도 가리지 않는다는 결정 043의 요구가 그 띠 안에서 지켜진다.
 */
export function CornerLabel({ label, onTap }: { label: string; onTap?: () => void }) {
  /*
   * 손을 받지 않는 이름 (scene-reveal §5.5 · 오너 실기기 관찰 2).
   *
   * `onTap`이 없으면 이름은 **글자로만** 선다. 긁는 종이에서는 문이 뜬 뒤에도 손이 계속
   * 종이 위에 있어서, 두 번째 탭 자리는 문을 넓히는 것이 아니라 긁을 자리를 빼앗는다.
   * 문은 그때 하나 — 들린 모서리뿐이다.
   */
  if (onTap === undefined) {
    return (
      <p
        data-testid="paper-corner-label"
        className="play-paper-corner-label pointer-events-none font-display text-lg leading-none text-ink"
      >
        {label}
      </p>
    )
  }

  return (
    <button
      type="button"
      data-testid="paper-corner-label"
      onPointerDown={onTap}
      onClick={(event) => {
        if (fromKeyboard(event)) onTap()
      }}
      className="play-paper-corner-label font-display text-lg leading-none text-ink"
    >
      {label}
    </button>
  )
}
