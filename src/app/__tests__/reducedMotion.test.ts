import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { MOTION_PRESETS } from '@/lib/subjects/themes'

/**
 * 감속 설정의 예외 하나 (play-loop §7.4 · §2.1 · 결정 044의 개정).
 *
 * S5는 감속 설정에서 첫 프레임에 선다 — 여행도 걸음도 돌지 않는다. 그 규칙의 유일한
 * 예외가 **탭에 대한 대답**이고, 이 파일이 지키는 것이 그 경계다: 대답 다섯은 살아 있고
 * 스스로 도는 것들은 서 있어야 한다.
 *
 * jsdom은 스타일시트를 적용하지 않으므로 검증 대상은 규칙 자체다 — 감속 블록의 본문을
 * 읽어 무엇이 되살아나고 무엇이 되살아나지 않는지 확인한다. 실기기의 화면은 ui 라운드의
 * 스크린샷이 본다.
 */

const CSS = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')

/** `@media (prefers-reduced-motion: reduce)`의 본문 — 중괄호를 세어 잘라 낸다. */
function reducedMotionBlock(): string {
  const at = CSS.indexOf('@media (prefers-reduced-motion: reduce)')
  expect(at).toBeGreaterThan(-1)

  const open = CSS.indexOf('{', at)
  let depth = 0

  for (let index = open; index < CSS.length; index += 1) {
    if (CSS[index] === '{') depth += 1
    if (CSS[index] === '}') {
      depth -= 1
      if (depth === 0) return CSS.slice(open + 1, index)
    }
  }

  throw new Error('unbalanced braces in globals.css')
}

describe('prefers-reduced-motion', () => {
  const block = reducedMotionBlock()

  it('stops everything that moves on its own', () => {
    expect(block).toContain('animation-duration: 0.01ms !important')
    expect(block).toContain('animation-iteration-count: 1 !important')
    expect(block).toContain('transition-duration: 0.01ms !important')
  })

  it('answers a tap all the same — 무반응은 고장 신호다 (§2.1)', () => {
    for (const preset of MOTION_PRESETS) {
      expect(block).toContain(`.play-alive-react-${preset}`)
    }
  })

  it('gives each answer its own full length back, never the 0.01ms one', () => {
    expect(block).toContain('animation-duration: var(--play-alive-answer) !important')
    // 빙그르르 한 바퀴만 길다 (§7.4).
    expect(block).toContain('animation-duration: var(--play-alive-answer-turn) !important')
  })

  it('leaves the loops standing — the exception is the tap, not the motion', () => {
    for (const preset of MOTION_PRESETS) {
      expect(block).not.toContain(`.play-alive-travel-${preset}`)
      expect(block).not.toContain(`.play-alive-step-${preset}`)
    }
  })

  it('lets the curled corner rest — its breath is a nudge, not an answer', () => {
    expect(block).not.toContain('play-paper-corner')
  })
})
