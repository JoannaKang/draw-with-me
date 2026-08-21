'use client'

import { PlayFlow } from '@/components/play/PlayFlow'
import { TimerBar } from '@/components/session/TimerBar'

/**
 * 놀이 루프 한 바퀴, 세션 밖에서 (결정 016의 `/dev/probe`와 같은 자리 — 아무 데서도 링크
 * 하지 않는다).
 *
 * 본 플로우(`/`)는 S0의 시작 홀드를 지나야 열리고, 그 뒤로는 시계가 돌아간다. 여기는 그
 * 두 가지 없이 **한 바퀴를 몇 번이고 돌려 보는 자리**다: 실기기에서 애플펜슬을 들고
 * S1 → S2 연출 → 따라 그리기 → 색칠 → 살아나는 그림 → 「또 그리기」를 반복해 보기 위한
 * 것. 보호자 스트립은 진짜라서, 무대에 남는 자리도 진짜 자리다.
 *
 * 루프 자체는 `PlayFlow` 그대로다 — 이 화면이 따로 아는 것은 아무것도 없다. 여기서 보이는
 * 것과 본 플로우에서 보이는 것이 어긋날 수 없는 것이 이 구성의 요점이다.
 */
export default function StagePage() {
  return (
    /* 본 플로우와 같은 제스처 잠금 (4라운드 A) — 실기기에서 펜을 확인하는 자리라
       여기서 손날이 여백을 스크롤로 끌면 볼 것을 못 본다. */
    <div className="play-no-pan relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />
      <PlayFlow />
    </div>
  )
}
