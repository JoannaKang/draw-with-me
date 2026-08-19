import { PlayStage } from '@/components/play/PlayStage'
import { TracingGuide } from '@/components/play/TracingGuide'
import { TimerBar } from '@/components/session/TimerBar'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'

/**
 * The play-loop stage, on its own, off the child's path — the same arrangement
 * decision 016 made for the pencil probe. Nothing links here.
 *
 * It exists so the stage skeleton and a tracing asset can be looked at on a
 * real iPad before either is wired into the flow: the guardian strip is the
 * real one, so the height left for the stage is the real height. No copy, no
 * controls in the tool strip — the strip is here to prove it holds its place
 * while it is empty (play-loop §2.2).
 */
export default function StagePage() {
  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />
      <PlayStage>
        <TracingGuide art={DINOSAUR_TRACING} />
      </PlayStage>
    </div>
  )
}
