'use client'

import { useCallback, useState } from 'react'

import { useLocale } from '@/lib/i18n/LocaleProvider'

type Reading = {
  pointerType: string
  pressure: number
  tiltX: number
  tiltY: number
}

/**
 * Setup-time diagnostic, not a product surface: confirms that the browser on
 * the actual iPad reports Apple Pencil pointer type, pressure and tilt before
 * any of the drawing logic depends on them. Expected to be deleted once the
 * real canvas exists.
 */
export function PencilProbe() {
  const { t } = useLocale()
  const [reading, setReading] = useState<Reading | null>(null)

  const record = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    setReading({
      pointerType: event.pointerType,
      pressure: event.pressure,
      tiltX: event.tiltX,
      tiltY: event.tiltY,
    })
  }, [])

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold">{t('setup.probe.heading')}</h2>
      <p className="mt-1 text-sm text-muted">{t('setup.probe.hint')}</p>

      <div
        onPointerDown={record}
        onPointerMove={record}
        className="mt-4 grid h-40 place-items-center rounded-xl border-2 border-dashed border-border text-sm text-muted"
        style={{ touchAction: 'none' }}
      >
        {reading ? (
          <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-foreground tabular-nums">
            <dt className="text-muted">{t('setup.probe.pointerType')}</dt>
            <dd>{reading.pointerType}</dd>
            <dt className="text-muted">{t('setup.probe.pressure')}</dt>
            <dd>{reading.pressure.toFixed(3)}</dd>
            <dt className="text-muted">{t('setup.probe.tilt')}</dt>
            <dd>
              {reading.tiltX}° / {reading.tiltY}°
            </dd>
          </dl>
        ) : (
          <span>{t('setup.probe.waiting')}</span>
        )}
      </div>
    </section>
  )
}
