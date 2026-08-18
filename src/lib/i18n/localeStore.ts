import { DEFAULT_LOCALE, isLocale, resolveLocale, type Locale } from './locales'

const STORAGE_KEY = 'draw-with-me.locale'

let current: Locale | null = null
const listeners = new Set<() => void>()

function readStored(): Locale | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return isLocale(stored) ? stored : null
  } catch {
    // Private browsing or storage disabled — fall back to the device language.
    return null
  }
}

function detect(): Locale {
  // The parent's saved choice wins; otherwise follow the device language (PRD 4.6).
  return readStored() ?? resolveLocale(navigator.languages ?? [navigator.language])
}

/**
 * Locale lives outside React so `useSyncExternalStore` can serve a stable
 * server snapshot during hydration and the real, device-derived value straight
 * after — without a setState-in-effect cascade.
 */
export const localeStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  getSnapshot(): Locale {
    // Cached: getSnapshot must return a referentially stable value per change.
    current ??= detect()
    return current
  },

  getServerSnapshot(): Locale {
    return DEFAULT_LOCALE
  },

  set(next: Locale) {
    if (current === next) return
    current = next
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Persisting is best-effort; the in-memory choice still applies.
    }
    for (const listener of listeners) listener()
  },

  /** Test seam: drops the cached value so the next read re-detects. */
  reset() {
    current = null
    for (const listener of listeners) listener()
  },
}
