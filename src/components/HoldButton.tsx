'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * The guardian gate (decision 011, flows §3): a small target plus a hold long
 * enough that a toddler resting a palm on the screen never passes it, but short
 * enough that an adult does not wonder whether the tap registered.
 */
export const HOLD_MS = 800

/** Rewinding is faster than filling — leaving is meant to feel like nothing happened. */
const REWIND_MS = 180

type HoldButtonProps = {
  onComplete: () => void
  /**
   * Standing instruction beside the target. flows §3: it is on screen from the
   * first frame, so it can never read as feedback about a hold that was missed.
   */
  hint?: string
  holdMs?: number
  className?: string
  children: ReactNode
}

export function HoldButton({
  onComplete,
  hint,
  holdMs = HOLD_MS,
  className,
  children,
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clear = useCallback(() => {
    if (timer.current === null) return
    clearTimeout(timer.current)
    timer.current = null
  }, [])

  useEffect(() => clear, [clear])

  const begin = useCallback(() => {
    if (timer.current !== null) return

    setHolding(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setHolding(false)
      onComplete()
    }, holdMs)
  }, [holdMs, onComplete])

  /**
   * Letting go early rewinds and says nothing at all — no message, no shake, no
   * stored state. Nothing happened (flows §3, PRD 4.2).
   */
  const cancel = useCallback(() => {
    clear()
    setHolding(false)
  }, [clear])

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onPointerDown={begin}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        className={`stamp-button relative overflow-hidden ${className ?? ''}`}
      >
        {/* Progress fills along the target rather than counting down in words. */}
        <span
          aria-hidden="true"
          data-hold-progress=""
          data-holding={holding}
          className="absolute inset-0 origin-left bg-mustard transition-transform ease-linear"
          style={{
            transform: holding ? 'scaleX(1)' : 'scaleX(0)',
            transitionDuration: `${holding ? holdMs : REWIND_MS}ms`,
          }}
        />
        <span className="relative">{children}</span>
      </button>

      {hint ? <span className="text-sm text-ink-soft">{hint}</span> : null}
    </div>
  )
}
