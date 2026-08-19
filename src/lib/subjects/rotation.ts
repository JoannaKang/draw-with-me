/**
 * Which turn of the variation pool this session is on (flows §6.8).
 *
 * The pool holds four and the board shows three, so the set has to move — but
 * never at random: a deterministic turn of one per session means the child has
 * seen the whole pool by the fourth session, and no variation can go missing
 * for weeks the way sampling allows (decision 025).
 *
 * The count is a device fact, not a session fact, which is why it lives here
 * and not in `sessionStore`: the store holds the clock, and this outlives it.
 */

export const ROTATION_STORAGE_KEY = 'draw-with-me.sessionCount'

function readCount(): number {
  try {
    const stored = Number(window.localStorage.getItem(ROTATION_STORAGE_KEY))
    // Anything unreadable counts as "no sessions yet". There is no failure
    // state to report — the board simply opens at the top of the pool.
    return Number.isInteger(stored) && stored > 0 ? stored : 0
  } catch {
    // Private browsing or storage disabled.
    return 0
  }
}

/**
 * Counted at the S0 start hold, which is the moment flows §6.8 fixes the
 * exposure set: from here to the end of the session the board shows the same
 * three cards in the same order, however often it is opened.
 */
export function countSessionStart() {
  try {
    window.localStorage.setItem(ROTATION_STORAGE_KEY, String(readCount() + 1))
  } catch {
    // Best effort: without storage every session is the first one, which is
    // still a board full of cards.
  }
}

/** The rotation of the session running now — the first session is 0. */
export function currentRotation(): number {
  return Math.max(0, readCount() - 1)
}
