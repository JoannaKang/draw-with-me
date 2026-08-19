/** Guardian-facing session lengths, in minutes (flows §2.2 · §2.3). */

export const MS_PER_MINUTE = 60_000

export const PRESET_MINUTES = [5, 10, 15, 20, 30] as const

export type PresetMinutes = (typeof PRESET_MINUTES)[number]

export const DEFAULT_MINUTES = 15

/** Lower bound = PRD 1.4's "5~15 minutes"; upper bound = the WHO daily hour. */
export const MIN_MINUTES = 5
export const MAX_MINUTES = 60
export const STEP_MINUTES = 5

/**
 * Snaps a custom length onto the 5-minute grid inside 5..60.
 *
 * Off-grid or out-of-range values cannot be produced by the stepper, so this is
 * a defensive net rather than validation: it never reports a problem, it just
 * hands back the nearest usable value (ties round up).
 */
export function clampCustomMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return DEFAULT_MINUTES

  const snapped = Math.round(minutes / STEP_MINUTES) * STEP_MINUTES
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, snapped))
}
