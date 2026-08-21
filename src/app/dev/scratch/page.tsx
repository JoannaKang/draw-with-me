'use client'

import { FillingBoard } from '@/components/play/FillingBoard'
import { TimerBar } from '@/components/session/TimerBar'

/**
 * SF 칠하기 한 화면, 세션 밖에서 (결정 016의 `/dev/probe`와 같은 자리 — 아무 데서도
 * 링크하지 않는다).
 *
 * `/dev/stage`는 단계 2의 한 바퀴를 그대로 두고, 여기는 **단계 1의 표면 하나**를 연다:
 * 빈 종이와 색 패드 여섯, 그리고 그 위를 실제로 칠해 보는 일. 실기기에서 애플펜슬로
 * 붓 굵기와 필압, 패드의 지름과 간격을 확인하는 자리다.
 *
 * 보호자 스트립은 진짜라서 무대에 남는 자리도 진짜 자리다 — 도구 띠 예산 안에 패드
 * 여섯이 실제로 들어가는지는 이 띠가 있어야 확인된다.
 */
export default function ScratchPage() {
  return (
    /* 본 플로우와 같은 제스처 잠금 (4라운드 A) — 손날이 여백을 스크롤로 끌면
       칠하던 획이 `pointercancel`로 끊긴다. */
    <div className="play-no-pan relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />
      <FillingBoard />
    </div>
  )
}
