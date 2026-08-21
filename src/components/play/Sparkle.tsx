import { GUIDE_WIDTH } from '@/lib/subjects/tracing'
import type { StagePoint } from '@/lib/tracing/centreline'

/**
 * 손그림 반짝이 하나 (톤앤매너 §5 ⑥ · play-loop §2.4).
 *
 * 네 갈래, 가운데가 열려 있어 그려진 것처럼 보인다 — 인쇄된 별표가 아니다. 루프가 쓰는
 * 반응 언어 하나이고 모티프가 아니다: S2 종이 도착, 아이 영역의 무상태 탭, 그리고
 * 드러남의 마지막 박자가 같은 것을 쓴다 (scratch-loop §2.7 · §6.3).
 *
 * **파티클이 아니다.** 서너 개까지이고 분출하지 않는다 (§6.3 · PRD 4.7 과자극 방지).
 * 색은 `play-sparkle`이 든다 — 진한 머스타드(결정 042).
 */

/** 기본 크기 — S2가 쓰던 값 그대로. 무대 단위라 종이가 커져도 같은 크기다. */
export const SPARKLE_SIZE = GUIDE_WIDTH * 0.9

export function Sparkle({
  testId,
  at,
  className,
  size = SPARKLE_SIZE,
  style,
}: {
  testId: string
  at: StagePoint
  className: string
  /** 갈래 하나의 길이가 아니라 반짝이 한 개의 지름. */
  size?: number
  /** 등장 시점을 미루는 것 하나뿐 — 값은 토큰에서 온다. */
  style?: React.CSSProperties
}) {
  const arm = size / 2
  const gap = arm * 0.35

  return (
    <g
      data-testid={testId}
      className={className}
      transform={`translate(${at.x} ${at.y})`}
      strokeWidth={size * (0.14 / 0.9)}
      style={style}
    >
      <path
        d={`M 0 ${-arm} V ${-gap} M 0 ${gap} V ${arm} M ${-arm} 0 H ${-gap} M ${gap} 0 H ${arm}`}
      />
    </g>
  )
}
