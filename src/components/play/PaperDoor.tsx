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
 * 말린 모서리 (S5 문 재설계 · 오너 실관찰).
 *
 * 앞의 그림은 모서리 자리를 통째로 뒷면색으로 채운 삼각형이라, 아이에게 "그림을 가린
 * 불투명한 스티커"였다 — 아이는 그 자리를 칠하려고만 했다. 지금은 **종이의 모서리가
 * 저절로 벗겨지고 있다**로 읽히게 그린다 (100 × 100 상자, 꼭짓점이 오른쪽 위):
 *
 *   ① 벗겨진 틈 — 접힌 선 바깥, 꼭짓점 쪽. 옅은 그늘뿐이라 방금 칠한 그림이 비친다.
 *   ② 말린 뒷면 — 접힌 선 안쪽으로 굽어 들어간 잎 모양. 꼭짓점이 접혀 넘어온 자리가
 *      잎의 끝이고, 접힌 자리 쪽 한 단 어두운 띠가 면을 둥글게 만든다.
 *   ③ 드리운 그림자 — 같은 잎을 살짝 비켜 찍은 옅은 잉크. 말림이 종이에서 떠 있다는 표시.
 *
 * 잉크 선은 말린 가장자리 하나뿐이다. 접힌 선과 종이 테두리는 긋지 않는다 — 그으면 다시
 * 종이 위에 얹힌 도형이 된다. 색은 전부 `globals.css`의 토큰이고, 숨(넛지)도 거기 있다.
 */
const CURL_EDGE = 'M 56 0 C 57 14, 59 27, 64.8 35.2 C 73 41, 86 43, 100 44'
const CURL = `${CURL_EDGE} Z`
const CURL_BEND = 'M 56 0 C 60 12, 83 34, 100 44 Z'
const PEELED = 'M 56 0 L 100 0 L 100 44 Z'

export function PaperCorner({
  lifted,
  label,
  onTap,
  flapOnly = false,
  onCover = false,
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
  /**
   * 어두운 덮개의 모서리인가 (긁는 종이 SR). 뒷면이 크림으로 바뀐다 — 스크래치 카드의
   * 모서리가 벗겨질 때 보이는 그 뒷면이다. 크림 종이(SF·S4)의 뒷면은 한 톤 어두운 크림.
   */
  onCover?: boolean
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
      } ${onCover ? 'play-paper-corner-on-cover' : ''}`}
    >
      {/*
        그림은 손을 받지 않는다 — 받는 것은 버튼 자신이다 (§5.5). 숨을 쉬는 것도 그림이라
        타깃은 제자리에 있다.
      */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="play-paper-corner-art pointer-events-none"
      >
        <path d={PEELED} fill="var(--play-corner-under)" />
        <path d={CURL} transform="translate(-2.5 3.5)" fill="var(--play-corner-cast)" />
        <path d={CURL} fill="var(--play-corner-back)" />
        <path d={CURL_BEND} fill="var(--play-corner-back-shade)" />
        <path
          d={CURL_EDGE}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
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
