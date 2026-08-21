'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import { FillingSurface } from './FillingSurface'
import { PadRow } from './PadRow'
import { PlayStage } from './PlayStage'
import { createFillTally, type FillProgress } from '@/lib/fill/coverage'
import { DEFAULT_PAD, type PadColour } from '@/lib/paint/palette'
import { STAGE_VIEWBOX } from '@/lib/subjects/tracing'

/**
 * SF 칠하기 — 한 화면 (scratch-loop §5.1).
 *
 * 무대에는 빈 종이가 있고, 도구 띠에는 색 패드 여섯과 그 위 이름 한 줄이 있다.
 * **화면의 메시지는 없다** — 종이와 색뿐이고, 쥔 색의 이름은 조작 요소의 이름이지
 * 화면이 하는 말이 아니다(§5.1).
 *
 * 집계는 여기서 돈다(§6.1). 아이가 칠한 것이 실루엣 안에 얼마나 닿았는지, 종이 전체를
 * 얼마나 덮었는지 — 두 수 다 **화면에 나타나지 않는다.** 이 단계에서는 부모에게 넘기는
 * 것이 전부이고, 그 수가 공개를 부르는 것은 다음 단계다.
 *
 * 실루엣도 다음 단계다. 지금 무대에 실루엣 자산은 없고(ui가 만드는 중), 대신 합성
 * 도형 하나가 집계의 상대로 서 있다 — 화면에는 나오지 않는다.
 */

/**
 * 집계가 재는 상대 — 무대의 대각선 절반 (임시).
 *
 * 실루엣 자산이 붙는 자리다. 삼각형 하나면 "안"과 "밖"이 둘 다 있고 손으로 셀 수
 * 있으므로, 자산이 오기 전까지 집계가 실제로 도는지 실기기에서 확인하는 데 충분하다.
 * `samplePath`가 읽는 것은 `M`과 `C`뿐이라 직선도 베지어로 적는다.
 */
const DEV_SILHOUETTE = [
  'M 0 0',
  `C 0 0 ${STAGE_VIEWBOX.width} 0 ${STAGE_VIEWBOX.width} 0`,
  `C ${STAGE_VIEWBOX.width} 0 0 ${STAGE_VIEWBOX.height} 0 ${STAGE_VIEWBOX.height}`,
  'C 0 1000 0 0 0 0',
].join(' ')

export function FillingBoard({
  paused = false,
  onProgress,
}: {
  /** 커버 아래에서는 무대가 멈춘다 (§9.4 · 결정 034 / D-60). */
  paused?: boolean
  /**
   * 채움이 어디까지 왔는가 — 자국이 늘어날 때마다 (§6.1).
   *
   * 아이도 보호자도 이 수를 보지 않는다. 공개 시점을 정하는 쪽으로만 흐른다.
   */
  onProgress?: (progress: FillProgress) => void
}) {
  /** 처음부터 첫 자리가 집혀 있다 — 빨강 (§5.3 기본 선택 · §5.6 1행). */
  const [picked, setPicked] = useState<PadColour>(DEFAULT_PAD)

  /** 종이 한 장에 집계 하나. 렌더에 쓰이지 않으므로 상태가 아니다. */
  const tally = useMemo(() => createFillTally(DEV_SILHOUETTE), [])

  /** 보고 콜백은 ref로 든다 — 부모의 렌더 횟수가 이 보고의 박자가 되지 않게. */
  const report = useRef(onProgress)
  useEffect(() => {
    report.current = onProgress
  }, [onProgress])

  return (
    <div
      className={`flex min-h-0 w-full flex-1 flex-col ${paused ? 'play-paused' : ''}`}
    >
      <PlayStage tools={<PadRow picked={picked} onPick={setPicked} />}>
        <FillingSurface
          colour={picked}
          onSweep={(from, to, radius) => report.current?.(tally.extend(from, to, radius))}
        />
      </PlayStage>
    </div>
  )
}
