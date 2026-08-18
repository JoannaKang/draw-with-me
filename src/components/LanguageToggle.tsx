'use client'

import { useLocale } from '@/lib/i18n/LocaleProvider'
import { LOCALES, LOCALE_LABELS } from '@/lib/i18n/locales'

/** Parent-facing control (PRD 4.6). Deliberately small — it is not for the child. */
export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale()

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-ink-soft">{t('settings.language')}</span>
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
