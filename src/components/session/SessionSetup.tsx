'use client'

import { useState, useSyncExternalStore } from 'react'

import { ColourfulTitle } from '@/components/ColourfulTitle'
import { HoldButton } from '@/components/HoldButton'
import { drawingsStore } from '@/lib/drawings/drawingsStore'
import { useLocale } from '@/lib/i18n/LocaleProvider'
import {
  DEFAULT_MINUTES,
  MS_PER_MINUTE,
  PRESET_MINUTES,
  STEP_MINUTES,
  type PresetMinutes,
} from '@/lib/session/durations'
import { sessionStore } from '@/lib/session/sessionStore'
import { countSessionStart } from '@/lib/subjects/rotation'

/**
 * S0 — the only screen with nothing for the child to touch (flows §2).
 *
 * Every reachable value is a length the app is happy to run, so there is no
 * validation, no disabled control and no warning anywhere below: the stepper
 * simply goes quiet at its bounds (flows §2.3, PRD 4.2).
 */
export function SessionSetup() {
  const { t } = useLocale()
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )
  const [customOpen, setCustomOpen] = useState(false)

  const minutes = session.durationMs / MS_PER_MINUTE

  const choosePreset = (preset: PresetMinutes) => {
    sessionStore.setDuration(preset)
    // flows §2.3: the two ways of choosing are never active at the same time.
    setCustomOpen(false)
  }

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <div className="flex flex-col items-center gap-2">
        <ColourfulTitle
          text={t('app.title')}
          className="font-display text-5xl leading-tight tracking-tight"
        />
        <h2 className="marker-underline font-display text-3xl text-anchor">
          {t('session.setup.heading')}
        </h2>
      </div>

      {/* One row of five, never wrapped — the row reads as a ruler of
          short-to-long even to a child who cannot read the numbers (§2.2).

          줄 자체가 ② 체크리스트 리본 배너다 (톤앤매너 5장 ② · flows §2.1 · screen-map §6):
          "얼마나 놀지"는 보호자와 아이가 함께 체크하는 목록 한 줄이고, 고른 칸에는 상자
          밖으로 삐져나간 ✓가 그어진다. 선택 표시는 그래서 두 겹이다 — 한 단 커지는 칩과
          손으로 그은 체크. 숫자를 못 읽는 아이에게 전달되는 것은 뒤엣것이다. */}
      <div
        role="group"
        aria-label={t('session.setup.heading')}
        className="checklist-ribbon flex flex-row flex-nowrap items-center justify-center gap-3"
      >
        {PRESET_MINUTES.map((preset) => {
          const selected = !customOpen && preset === minutes

          return (
            <button
              key={preset}
              type="button"
              aria-pressed={selected}
              onClick={() => choosePreset(preset)}
              className={`stamp-button flex flex-col items-center leading-none ${
                selected
                  ? 'bg-mustard px-6 py-5 text-2xl text-ink'
                  : 'bg-card px-4 py-3 text-xl text-ink-soft'
              }`}
            >
              <span className="font-display">{t(`session.setup.preset.${preset}`)}</span>

              {/* 체크가 상자 밖으로 나가는 쪽(오른쪽 위)을 비워 둔다 — "기본"이 그 자리에
                  있으면 삐져나간 획이 글자를 긋고 지나간다. */}
              <span className="mt-2 flex flex-col items-center gap-1">
                <CheckBox ticked={selected} />
                {preset === DEFAULT_MINUTES ? (
                  <span className="text-xs text-ink-soft">
                    {t('session.setup.preset.default')}
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
      </div>

      {customOpen ? (
        <div className="flex items-center gap-5">
          <button
            type="button"
            aria-label={t('session.setup.custom.less')}
            onClick={() => sessionStore.setDuration(minutes - STEP_MINUTES)}
            className="stamp-button bg-card px-5 py-2 text-2xl text-ink"
          >
            {/* Glyphs, not copy — the readable name comes from the dictionary. */}
            <span aria-hidden="true">−</span>
          </button>

          <span className="font-display text-3xl text-ink tabular-nums">
            {minutes}
            <span className="ml-1 text-2xl">{t('session.setup.custom.unit')}</span>
          </span>

          <button
            type="button"
            aria-label={t('session.setup.custom.more')}
            onClick={() => sessionStore.setDuration(minutes + STEP_MINUTES)}
            className="stamp-button bg-card px-5 py-2 text-2xl text-ink"
          >
            <span aria-hidden="true">+</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCustomOpen(true)}
          className="text-base text-ink-soft underline decoration-dotted underline-offset-4"
        >
          {t('session.setup.custom.open')}
        </button>
      )}

      <HoldButton
        onComplete={() => {
          /* flows §6.8 fixes the variation sets at exactly this moment, so the
             session count moves here rather than when the board mounts. */
          countSessionStart()
          /* 새 세션의 빈 서랍 — 오늘의 요약이 어제 그린 것을 세지 않는다
             (play-loop §8.4). 회전 카운터와 같은 자리다 (결정 036). */
          drawingsStore.beginSession()
          sessionStore.startSession()
        }}
        hint={t('session.setup.start.hold')}
        className="bg-card px-12 py-5 font-display text-3xl text-ink"
      >
        {t('session.setup.start')}
      </HoldButton>

      <p className="text-sm text-ink-soft">{t('session.setup.guardianNote')}</p>
    </div>
  )
}

/**
 * 손그림 체크박스 하나 (톤앤매너 5장 ②).
 *
 * 상자는 삐뚤빼뚤하고, 체크는 상자 밖으로 빠져나간다 — 그것이 이 모티프가 말하는 전부다:
 * 인쇄된 양식이 아니라 사람이 방금 그은 표시. 그래서 `overflow: visible`이고, 획도 상자와
 * 같은 굵기가 아니다.
 *
 * 접근성 이름을 갖지 않는다. 이 그림은 버튼이 이미 `aria-pressed`로 말하고 있는 것을
 * 눈으로 한 번 더 말할 뿐이라, 읽어 주면 같은 사실이 두 번 들린다.
 */
function CheckBox({ ticked }: { ticked: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="checklist-tick h-5 w-5 shrink-0"
      strokeWidth="2.2"
    >
      {/* 네 변이 조금씩 어긋난 상자 — 자로 그은 사각형은 이 화면에 없다 (톤앤매너 3장). */}
      <path d="M 3.4 4.6 L 20.6 3.2 L 21.4 20.4 L 4.2 21.2 Z" />

      {ticked ? (
        /* 오른쪽 위 끝이 뷰박스 밖(26, -2)이라 상자 밖으로 삐져나간다. */
        <path d="M 5.5 12.4 L 10.8 19.2 L 26 -2" strokeWidth="3.4" />
      ) : null}
    </svg>
  )
}
