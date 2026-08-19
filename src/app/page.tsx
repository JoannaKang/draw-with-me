'use client'

import { useSyncExternalStore } from 'react'

import { PlayFlow } from '@/components/play/PlayFlow'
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
     */
    <div className={`flex flex-col ${roomy ? 'min-h-dvh' : 'h-dvh'}`}>
      {/* L1 spans the full width above everything, so the crayon's left end sits
          at the edge of the screen rather than inside the page gutter. It is
          absent from S0 as a preview only, and gone entirely at S6 — there is
          no time left to show (screen-map §0.3). */}
      {inPreview || ended ? null : <TimerBar />}

      <main
        className={`relative z-10 mx-auto flex w-full min-h-0 max-w-4xl flex-1 flex-col px-6 ${
          roomy ? 'gap-8 py-10' : 'gap-2 py-2'
        }`}
        style={
          roomy
            ? {
                paddingTop: 'calc(2.5rem + var(--safe-top))',
                paddingBottom: 'calc(2.5rem + var(--safe-bottom))',
              }
            : /* The session view must fit the viewport whole: the board is not
                 scrollable (decision 014), so nothing may push it below the fold. */
              { paddingBottom: 'var(--safe-bottom)' }
        }
      >
        {/* Guardian strip: the language toggle is a tap, not a gate (flows §3). */}
        <header className="flex items-start justify-end">
          <LanguageToggle />
        </header>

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
            <PlayFlow paused={isPaused} />
            {isPaused ? <PauseCover /> : null}
          </div>
        )}
      </main>
    </div>
  )
}
