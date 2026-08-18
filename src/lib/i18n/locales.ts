/**
 * Supported locales. MVP ships ko + en-GB (PRD 4.6); the structure is meant to
 * grow, so nothing outside this file should hardcode the list.
 */
export const LOCALES = ['ko', 'en-GB'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'ko'

/** Label used in the parent-facing language toggle, always in its own language. */
export const LOCALE_LABELS: Record<Locale, string> = {
  ko: '한국어',
  'en-GB': 'English',
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/**
 * Resolves a device language list (e.g. navigator.languages) to a supported
 * locale. Falls back to DEFAULT_LOCALE when nothing matches.
 */
export function resolveLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const lower = tag.toLowerCase()
    if (lower === 'ko' || lower.startsWith('ko-')) return 'ko'
    if (lower === 'en' || lower.startsWith('en-')) return 'en-GB'
  }
  return DEFAULT_LOCALE
}
