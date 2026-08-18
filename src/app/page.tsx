'use client'

import { ColourfulTitle } from '@/components/ColourfulTitle'
import { LanguageToggle } from '@/components/LanguageToggle'
import { PencilProbe } from '@/components/PencilProbe'
import { useLocale } from '@/lib/i18n/LocaleProvider'

export default function Home() {
  const { t } = useLocale()

  return (
    <main
      className="relative z-10 mx-auto flex w-full max-w-2xl flex-col gap-7 px-6 py-10"
      style={{
        paddingTop: 'calc(2.5rem + var(--safe-top))',
        paddingBottom: 'calc(2.5rem + var(--safe-bottom))',
      }}
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <ColourfulTitle
            text={t('app.title')}
            className="font-display text-5xl leading-tight tracking-tight"
          />
          <p className="marker-underline mt-2 inline-block text-base text-ink">
            {t('app.tagline')}
          </p>
        </div>
        <LanguageToggle />
      </header>

      <section className="paper-card p-6">
        <h2 className="font-display text-2xl text-anchor">{t('setup.status.heading')}</h2>
        <p className="mt-2 text-base leading-relaxed text-ink-soft">
          {t('setup.status.body')}
        </p>
      </section>

      <PencilProbe />
    </main>
  )
}
