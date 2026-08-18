'use client'

import { useLocale } from '@/lib/i18n/LocaleProvider'
import { LOCALES, LOCALE_LABELS } from '@/lib/i18n/locales'

/** Parent-facing control (PRD 4.6). Deliberately small — it is not for the child. */
export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale()

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted">{t('settings.language')}</span>
      <div role="group" aria-label={t('settings.language')} className="flex gap-1">
        {LOCALES.map((candidate) => (
          <button
            key={candidate}
            type="button"
            onClick={() => setLocale(candidate)}
            aria-pressed={locale === candidate}
            className={`rounded-full px-3 py-1 text-xs transition-colors ${
              locale === candidate
                ? 'bg-foreground text-background'
                : 'border border-border text-muted'
            }`}
          >
            {LOCALE_LABELS[candidate]}
          </button>
        ))}
      </div>
    </div>
  )
}
