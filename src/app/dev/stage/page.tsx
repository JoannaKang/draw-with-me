import { PlayStage } from '@/components/play/PlayStage'
import { TracingGuide } from '@/components/play/TracingGuide'
import { TracingSurface } from '@/components/play/TracingSurface'
import { TimerBar } from '@/components/session/TimerBar'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'

/**
 * The play-loop stage, on its own, off the child's path — the same arrangement
 * decision 016 made for the pencil probe. Nothing links here.
 *
 * It exists so the stage and a tracing asset can be drawn on with a real Apple
 * Pencil before S3 is wired into the flow: the guardian strip is the real one,
 * so the height left for the stage is the real height, and the drawing surface
 * is the real one on top of the real guide. Nothing else of S3 is here yet —
 * no start arrow, no crayon tin, no completion — so the tool strip is still
 * holding its place empty (play-loop §2.2).
 */
export default function StagePage() {
  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />
      <PlayStage>
        <TracingGuide art={DINOSAUR_TRACING} />
        <TracingSurface art={DINOSAUR_TRACING} />
      </PlayStage>
    </div>
  )
}
