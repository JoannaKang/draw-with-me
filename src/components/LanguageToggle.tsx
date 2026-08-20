'use client'

import { useLocale } from '@/lib/i18n/LocaleProvider'
import { LOCALES, LOCALE_LABELS } from '@/lib/i18n/locales'

/**
 * Parent-facing control (PRD 4.6). Deliberately small — it is not for the child.
 *
 * 라벨은 자기 색을 정하지 않고 **놓인 자리의 색을 물려받는다**. 보호자 코너는 한 자리가
 * 아니라 두 자리이기 때문이다 (screen-map §0.2): 놀이 중에는 딥그린 스트립 위 한 줄
 * 오른쪽 끝이고, S6에서는 크림 종이 위 우상단이다. 같은 물건이 두 바닥 위에 서므로 색을
 * 스스로 못박으면 한쪽에서 반드시 읽히지 않는다.
 */
export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale()

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm">{t('settings.language')}</span>
      <div role="group" aria-label={t('settings.language')} className="flex gap-2">
        {LOCALES.map((candidate) => (
          <button
            key={candidate}
            type="button"
            onClick={() => setLocale(candidate)}
            aria-pressed={locale === candidate}
            className={`stamp-button px-4 py-1.5 text-sm ${
              locale === candidate
                ? 'bg-mustard text-ink'
                : 'bg-card text-ink-soft'
            }`}
          >
            {LOCALE_LABELS[candidate]}
          </button>
        ))}
      </div>
    </div>
  )
}
