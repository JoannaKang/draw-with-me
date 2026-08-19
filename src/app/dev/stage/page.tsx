'use client'

import { useRef, useState } from 'react'

import { AliveBoard } from '@/components/play/AliveBoard'
import { PaintingBoard, type PaintedArtwork } from '@/components/play/PaintingBoard'
import { TracingBoard } from '@/components/play/TracingBoard'
import type { TracedArtwork } from '@/components/play/TracingSurface'
import { TimerBar } from '@/components/session/TimerBar'
import { DINOSAUR_COLOURING } from '@/lib/subjects/colouringArt/dinosaur'
import { DINOSAUR_TRACING } from '@/lib/subjects/tracingArt/dinosaur'
import { THEMES } from '@/lib/subjects/themes'

/**
 * S3 → S4 → S5, on their own and off the child's path — the same arrangement
 * decision 016 made for the pencil probe. Nothing links here.
 *
 * It exists so the loop can be gone through with a real Apple Pencil before it
 * is wired into the flow: the arrow, the filling, the joining up, the crayon
 * tin, then the palette, the bloom of colour, the marks on the bare paper and
 * the lifted corner, and then the drawing walking about on a stage of its own.
 * The guardian strip is the real one, so the room left for the stage is the real
 * room.
 *
 * 종이는 한 장이다 (play-loop §2.2). The tracing board hands its artwork to the
 * colouring board, which hands the three layers on to the stage — same place,
 * same size, nothing redrawn. That is the whole of D-43 and of §7.2, and it is
 * the thing worth watching for on the device.
 *
 * 「또 그리기」는 여기서 맨 처음으로 돌아간다 (§7.5의 행선지는 S1a이고, 이 화면에는
 * 테마판이 없다). 한 바퀴가 실제로 한 바퀴인지 보는 것이 이 화면의 몫이다.
 */

/** 공룡이 살아나는 방식 — 테마가 이미 정해 두었다 (계약 10항). */
const DINOSAUR_MOTION =
  THEMES.find((theme) => theme.slug === 'dinosaur')?.motion ?? 'walk'

/** 한 획도 긋지 않고 통을 연 경우 — 빈 종이도 종이다 (§5.7). */
const BLANK: TracedArtwork = {
  art: DINOSAUR_TRACING,
  trails: [],
  strokes: DINOSAUR_TRACING.strokes.map(() => ({ spans: [], complete: false })),
}

export default function StagePage() {
  const [handed, setHanded] = useState<TracedArtwork | null>(null)
  const [alive, setAlive] = useState<PaintedArtwork | null>(null)

  /** 마지막으로 본 종이. 렌더에 쓰이지 않으므로 ref다 — 획마다 화면을 다시 그리지 않는다. */
  const latest = useRef<TracedArtwork | null>(null)

  return (
    <div className="relative z-10 flex h-dvh w-full flex-col overflow-hidden">
      <TimerBar />

      {alive !== null ? (
        <AliveBoard
          painted={alive}
          motion={DINOSAUR_MOTION}
          onDrawAgain={() => {
            /* 새 바퀴 — 빈 종이부터 다시. 실제 행선지는 S1a 테마판이다 (§7.5). */
            latest.current = null
            setAlive(null)
            setHanded(null)
          }}
        />
      ) : handed === null ? (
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
          onComeAlive={setAlive}
        />
      )}
    </div>
  )
}
