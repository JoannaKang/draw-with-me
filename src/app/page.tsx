'use client'

import { useSyncExternalStore } from 'react'

import { PickBoardProvider, usePickBoardCorner } from '@/components/play/PickBoardDoor'
import { ScratchFlow } from '@/components/play/ScratchFlow'
import { LanguageToggle } from '@/components/LanguageToggle'
import { PauseCover } from '@/components/session/PauseCover'
import { SessionEnd } from '@/components/session/SessionEnd'
import { SessionSetup } from '@/components/session/SessionSetup'
import { TimerBar } from '@/components/session/TimerBar'
import { phaseOf } from '@/lib/session/sessionClock'
import { sessionStore } from '@/lib/session/sessionStore'
import { useSessionTick } from '@/lib/session/useSessionTick'

export default function Home() {
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )

  /*
   * Which screen is showing is a question about time, not only about stored
   * facts: `ended` is "the agreed length has run out", which nothing in the
   * snapshot records. So the page takes the same repaint signal the timer bar
   * takes and asks the pure reader — `phaseOf` with a `now` from state, never
   * a `Date.now()` read during render.
   */
  const now = useSessionTick()
  const phase = phaseOf(session, now)

  /*
   * 보호자 코너의 한 자리 (scratch-loop §7.4 · §8.2).
   *
   * 코너는 L1 안이고 놀이 화면은 그 아래 상자 안이라 한쪽이 다른 쪽의 자손이 아니다.
   * 그래서 페이지가 자리를 내어 주고, 놀이 화면이 S5일 때만 「고르는 판」을 건다 —
   * 스트립은 자기 위에 무엇이 서는지 알 필요가 없다.
   */
  const { door, slot } = usePickBoardCorner()

  const inPreview = phase === 'preview'
  const ended = phase === 'ended'
  const isPaused = phase === 'paused'
  /* S0 and S6 are both roomy screens with one thing on them; S1~S5 must fit the
     viewport whole because the board underneath cannot scroll. */
  const roomy = inPreview || ended

  return (
    /*
     * 놀이 루프는 뷰포트를 꽉 채우고 스크롤하지 않는다 (결정 014 · D-43): 무대의 높이는
     * "남은 자리 전부"라, 화면 전체가 하나의 세로 흐름이어야 그 값이 정해진다. S0·S6은
     * 반대로 내용이 자랄 수 있어야 하므로 최소 높이만 준다.
     *
     * 그래서 제스처 잠금도 여기서 갈린다 (4라운드 A · 오너 관찰 1). 스크롤할 것이 없는
     * 화면에서는 스크롤 제스처를 통째로 막는다 — 손날이 무대 여백에 얹혀 페이지가 튀고
     * 그리던 획이 `pointercancel`로 끊기던 것이 그 제스처였다. 자랄 수 있는 S0·S6은
     * 열어 둔다: 잠그면 세로가 빠듯한 기기에서 손이 닿지 않는 부분이 생긴다.
     */
    <div
      data-testid="app-shell"
      className={`flex flex-col ${roomy ? 'min-h-dvh' : 'h-dvh play-no-pan'}`}
    >
      {/* L1 spans the full width above everything, so the crayon's left end sits
          at the edge of the screen rather than inside the page gutter. S0 gets
          the same row as a preview (flows §2.1), and at S6 the layer is gone
          entirely — there is no time left to show (screen-map §0.3).

          보호자 영역이 이 한 줄이다 (결정 039): 언어 토글은 아래에 줄을 하나 더 만들지
          않고 이 줄의 오른쪽 끝, 보호자 코너에 선다 (screen-map §0.2). 그 줄이 없어진
          만큼이 그대로 무대의 세로 예산으로 돌아간다. */}
      {ended ? null : (
        <TimerBar
          corner={
            <div className="flex items-center gap-3">
              {door}
              <LanguageToggle />
            </div>
          }
        />
      )}

      <main
        className={`relative z-10 mx-auto flex w-full min-h-0 flex-1 flex-col px-6 ${
          roomy ? 'max-w-4xl gap-8 py-10' : ''
        }`}
        style={
          roomy
            ? {
                /* 안전 영역은 화면 맨 위의 것이 먹는다: S0은 스트립이 이미 먹었으므로
                   여기서 한 번 더 더하면 두 번 밀린다. 스트립이 없는 S6에서만 더한다. */
                paddingTop: ended ? 'calc(2.5rem + var(--safe-top))' : undefined,
                paddingBottom: 'calc(2.5rem + var(--safe-bottom))',
              }
            : /* The session view must fit the viewport whole: the board is not
                 scrollable (decision 014), so nothing may push it below the fold. */
              { paddingBottom: 'var(--safe-bottom)' }
        }
      >
        {/* S6에만 남는 보호자 코너 (screen-map §0.2·§0.3). 타이머 층이 걷힌 화면이라
            토글이 설 줄이 없고, 그래서 우상단 코너가 그 자리다. 라벨은 여기 색을
            물려받는다 — 크림 위이므로 본문 보조색이다. */}
        {ended ? (
          <header className="flex items-start justify-end text-ink-soft">
            <LanguageToggle />
          </header>
        ) : null}

        {inPreview ? (
          <SessionSetup />
        ) : ended ? (
          <SessionEnd />
        ) : (
          /* The child's area, and the sheet that covers it during a pause. The
             guardian strip above is outside this box and stays reachable.

             놀이 루프 한 바퀴가 통째로 이 상자 안이다 (play-loop §2.2): S1의 판도, S2의
             연출도, 종이 위 세 장면도 전부 커버 아래로 함께 들어간다 (§8.2). */
          <div className="relative flex min-h-0 flex-1 flex-col">
            {/* 단계 1(채우기)이 기본값이다 (결정 052 · scratch-loop §2.3 규칙 1):
                처음 여는 가정에서 아무도 아무것도 고르지 않아도 만 2세가 놀 수 있어야
                한다. 단계 2(`PlayFlow`)는 휴면 중이고 전환 UI는 다음 라운드다. */}
            <PickBoardProvider value={slot}>
              <ScratchFlow paused={isPaused} />
            </PickBoardProvider>
            {isPaused ? <PauseCover /> : null}
          </div>
        )}
      </main>
    </div>
  )
}
