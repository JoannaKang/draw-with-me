'use client'

import { useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'

import { HoldButton } from '@/components/HoldButton'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import {
  phaseOf,
  remainingFraction,
  remainingMinutes,
  warmth,
  wrapUpBeat,
} from '@/lib/session/sessionClock'
import { sessionStore } from '@/lib/session/sessionStore'
import { TICK_MS, useSessionTick } from '@/lib/session/useSessionTick'

/** Percentages carried into inline styles, kept short so the DOM stays legible. */
const round = (value: number) => value.toFixed(3)

/**
 * L1 — the crayon timer bar, on screen for the whole session (flows §4).
 *
 * The child reads time as a length: the stick is pinned to the left and its
 * sharpened tip walks back as the session is used up, which is why the pause
 * handle (step 4) can sit at a fixed spot. Digits belong to the guardian strip
 * only — a two-year-old is never shown a countdown (flows §4.1).
 *
 * Nothing here is a warning: no red flash at the 20% mark, no alert role on the
 * closing count, no control disabled or removed (PRD 4.2 · CLAUDE.md rule 4).
 *
 * The bar says no goodbye of its own — at zero the whole layer leaves the
 * screen and S6 speaks (screen-map §0.3 · flows §7.1).
 *
 * **이 한 행이 보호자 스트립 전부다** (결정 039의 이월 항목 · screen-map §0.2). 손잡이와
 * 크레용과 남은 시간 옆, 줄의 오른쪽 끝이 보호자 코너이고 `corner`가 그 자리다 — 토글이
 * 쓰던 별도 줄이 사라지면서 그 36px이 아이의 무대로 돌아갔다 (globals.css의 세로 예산).
 *
 * S0에서는 같은 줄이 **미리보기**로 선다 (flows §2.1): 크레용은 꽉 찬 채 회색이고,
 * 일시정지 손잡이도 남은 시간도 없다 — 아직 흐르지 않은 시간에는 멈출 것도 남은 것도 없다.
 *
 * 마지막 1분의 안내문도 이 줄 안이다 (결정 047). 아래에 줄을 하나 더 만들면 그 높이만큼
 * 무대가 줄고, 무대가 화면에 따라 달라지지 않는 것이 D-43이다 — 시간이 만드는 예외도
 * 예외다.
 */
export function TimerBar({ corner }: { corner?: ReactNode }) {
  const { t } = useLocale()
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )

  // Only a repaint signal — every value below comes from a pure clock reader.
  const now = useSessionTick()

  const phase = phaseOf(session, now)
  const beat = wrapUpBeat(session, now)
  const closing = phase === 'nearEnd' || phase === 'wrapUp'
  const paused = phase === 'paused'
  /** 시작 전 — 크레용은 꽉 차 있고 아직 색이 없다 (flows §2.1). */
  const preview = phase === 'preview'
  /* The same handle, so the same words describe it and label it (flows §5.3). */
  const handleLabel = t(paused ? 'timer.resume.hold' : 'timer.pause.hold')

  const crayonStyle = {
    width: `${round(remainingFraction(session, now) * 100)}%`,
    // Matches the tick, so the steps join into one slide (flows §4.1).
    transitionDuration: `${TICK_MS}ms`,
    '--crayon-warmth': round(warmth(session, now)),
  } as CSSProperties

  return (
    <div className="relative z-20 w-full">
      <div
        className="flex items-center gap-4 border-b-2 border-ink bg-anchor px-4 pb-3"
        style={{ paddingTop: 'calc(0.75rem + var(--safe-top))' }}
      >
        {/* L2 — the pause handle, at the crayon's blunt end. Fixed there so it
            never moves as the stick shortens (flows §5.1). */}
        {phase === 'ended' || preview ? null : (
          <HoldButton
            onComplete={
              paused
                ? () => sessionStore.resumeSession()
                : () => sessionStore.pauseSession()
            }
            label={handleLabel}
            hint={handleLabel}
            className="grid h-10 w-10 shrink-0 place-items-center bg-paper text-ink"
            wrapperClassName="flex shrink-0 items-center gap-2"
            hintClassName="text-sm whitespace-nowrap text-paper"
          >
            <PauseHand />
          </HoldButton>
        )}

        <div className="relative h-10 flex-1">
          <div
            data-testid="timer-crayon"
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 flex min-w-6 items-stretch transition-[width] ease-linear ${
              paused ? 'crayon-breath' : ''
            } ${phase === 'wrapUp' ? 'crayon-beat' : ''}`}
            style={crayonStyle}
          >
            <span
              className={`${
                preview ? 'crayon-preview' : 'crayon-ink'
              } flex-1 rounded-l-full border-2 border-r-0 border-ink`}
            />
            <span
              className={`${preview ? 'crayon-preview' : 'crayon-ink'} crayon-tip w-6 shrink-0`}
            />

            {closing ? <WavingFriend /> : null}
          </div>

          {/* The child's own heads-up, one line, no countdown and no instruction —
              drawing carries on underneath it (flows §4.3).

              보호자 스트립 **한 행 안**이다 (결정 047 — flows §4.3의 "아이 영역 상단"은 이
              결정으로 개정됐다). 무대 아래 별도 줄이던 자리에서 옮겨 왔고, 이유는 하나다:
              그 줄이 레이아웃 높이를 차지해 마지막 1분에만 무대가 8% 줄었다 (D-43 위반).

              트랙 위에 **겹쳐** 놓인다 — 행에 끼어드는 칸이면 안내문이 뜨는 순간 트랙이
              짧아지고, 그러면 크레용의 남은 길이가 한 번에 줄어든 것으로 보인다. 안내문이
              뜨는 마지막 60초에 자루는 트랙의 20% 이하라 둘은 반대쪽 끝에 있다
              (globals.css의 `--timer-notice-slot`). */}
          {closing ? (
            <p className="timer-closing-notice font-display text-base text-paper">
              {t('timer.nearEnd.notice')}
            </p>
          ) : null}

          {beat ? (
            <p className="timer-wrapup-count font-display text-3xl text-paper">
              {t(`timer.wrapUp.${beat}`)}
            </p>
          ) : null}
        </div>

        {/* The only digits on the screen, at the guardian's end of the strip.
            없는 화면이 하나 있다: S0에는 "남은 시간"이 없다 — 아직 아무것도 줄지 않았고,
            고른 길이는 바로 아래 프리셋 줄이 이미 말하고 있다 (flows §2.1·§4.1). */}
        {preview ? null : (
          <p className="flex shrink-0 items-baseline gap-2 text-paper">
            <span className="text-sm">{t('timer.remaining')}</span>
            <span className="font-display text-2xl tabular-nums">
              {remainingMinutes(session, now)}
            </span>
            <span className="text-sm">{t('timer.unit.minutes')}</span>
          </p>
        )}

        {/* 보호자 코너 (screen-map §0.2) — 줄의 오른쪽 끝, 아이 타깃의 1/4 이하. */}
        {corner === undefined ? null : (
          <div className="shrink-0 text-paper">{corner}</div>
        )}
      </div>
    </div>
  )
}

/**
 * The hand that holds the crayon still (flows §5.1). Drawn, not iconographic:
 * an open palm the guardian recognises without reading, at a quarter of a
 * child's target so a resting palm cannot find it (decision 011).
 */
function PauseHand() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.4 11V5.6a1.3 1.3 0 0 1 2.6 0V11" />
      <path d="M12 10.6V4.9a1.3 1.3 0 0 1 2.6 0V11" />
      <path d="M14.6 11.2V6.4a1.3 1.3 0 0 1 2.6 0v6.4" />
      <path d="M9.4 11.4V9.2a1.3 1.3 0 0 0-2.6 0v5.2l-1.5-1.6a1.3 1.3 0 0 0-1.9 1.8l3.6 4.3c.9 1 2 1.6 3.3 1.6h2.5a5 5 0 0 0 4.4-4.9" />
    </svg>
  )
}

/** A hand-drawn friend leaning over the tip, waving — no words, no urgency. */
function WavingFriend() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="hand-wave absolute -top-1 right-0 h-8 w-8 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="12" r="7" fill="var(--color-card)" />
      <circle cx="8.6" cy="11" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="13.4" cy="11" r="0.9" fill="currentColor" stroke="none" />
      <path d="M8.8 14.6c1.4 1.2 3 1.2 4.4 0" />
      <path d="M17.4 8.6 21 5.4" />
    </svg>
  )
}
