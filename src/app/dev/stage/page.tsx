'use client'

import { useRef, useState } from 'react'

import { PaintingBoard } from '@/components/play/PaintingBoard'
import { TracingBoard } from '@/components/play/TracingBoard'
import type { TracedArtwork } from '@/components/play/TracingSurface'
import { TimerBar } from '@/components/session/TimerBar'
import { DINOSAUR_COLOURING } from '@/lib/subjects/colouringArt/dinosaur'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'

/**
 * S3 → S4, on their own and off the child's path — the same arrangement decision
 * 016 made for the pencil probe. Nothing links here.
 *
 * It exists so the two screens can be gone through with a real Apple Pencil
 * before they are wired into the flow: the arrow, the filling, the joining up,
 * the crayon tin, and then the palette, the bloom of colour, the marks on the
 * bare paper and the lifted corner. The guardian strip is the real one, so the
 * room left for the stage is the real room.
 *
 * 종이는 한 장이다 (play-loop §2.2). The tracing board hands its artwork over and
 * the colouring board redraws it in the same place at the same size — which is
 * the whole of D-43, and the thing worth watching for on the device.
 *
 * S5가 아직 없다. 「움직여 봐!」는 여기서 아무 데도 가지 않는다 — 자리를 지키는 문구를
 * 대신 세우지 않는다. A screen that says "next time" to a two-year-old is a screen
 * that turned them down.
 */

/** 한 획도 긋지 않고 통을 연 경우 — 빈 종이도 종이다 (§5.7). */
const BLANK: TracedArtwork = {
  art: DINOSAUR_TRACING,
  trails: [],
  strokes: DINOSAUR_TRACING.strokes.map(() => ({ spans: [], complete: false })),
}

export default function StagePage() {
  const [handed, setHanded] = useState<TracedArtwork | null>(null)

  /** 마지막으로 본 종이. 렌더에 쓰이지 않으므로 ref다 — 획마다 화면을 다시 그리지 않는다. */
  const latest = useRef<TracedArtwork | null>(null)

  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />

      {handed === null ? (
        <TracingBoard
          art={DINOSAUR_TRACING}
          onArtwork={(artwork) => {
            latest.current = artwork
          }}
          onToPaint={() => setHanded(latest.current ?? BLANK)}
        />
      ) : (
        <PaintingBoard
          colouring={DINOSAUR_COLOURING}
          traced={handed}
          onComeAlive={() => undefined}
        />
      )}
    </div>
  )
}
