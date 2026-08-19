'use client'

import { TracingBoard } from '@/components/play/TracingBoard'
import { TimerBar } from '@/components/session/TimerBar'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'

/**
 * S3, on its own and off the child's path — the same arrangement decision 016
 * made for the pencil probe. Nothing links here.
 *
 * It exists so the whole life of the screen can be gone through with a real
 * Apple Pencil before S3 is wired into the flow: the arrow, the filling, the
 * joining up when a stroke is finished, the finale, and the crayon tin. The
 * guardian strip is the real one, so the room left for the stage is the real
 * room.
 *
 * 색칠 화면(S4)이 아직 없다. Both doors out of S3 lead there, so here they lead
 * nowhere: the paper stays exactly as the child left it. No line of copy stands
 * in for the missing screen — a screen that says "next time" to a two-year-old
 * is a screen that turned them down.
 */
export default function StagePage() {
  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />
      <TracingBoard art={DINOSAUR_TRACING} onToPaint={() => undefined} />
    </div>
  )
}
