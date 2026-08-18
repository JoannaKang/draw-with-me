'use client'

import { LanguageToggle } from '@/components/LanguageToggle'
import { PencilProbe } from '@/components/PencilProbe'
import { useLocale } from '@/lib/i18n/LocaleProvider'

export default function Home() {
  const { t } = useLocale()

  return (
    <main
      className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-10"
      style={{
        paddingTop: 'calc(2.5rem + var(--safe-top))',
        paddingBottom: 'calc(2.5rem + var(--safe-bottom))',
      }}
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('app.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('app.tagline')}</p>
        </div>
        <LanguageToggle />
      </header>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-lg font-semibold">{t('setup.status.heading')}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{t('setup.status.body')}</p>
      </section>

      <PencilProbe />
    </main>
  )
}
