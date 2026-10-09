import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

/**
 * 말린 모서리의 숨 — 두 단계가 상한이다 (S5 문 재설계 · 오너 실관찰).
 *
 * 넛지의 단계 전이는 상태도 타이머도 없이 CSS 애니메이션 두 개의 시작 시각만으로 일어난다:
 * 얕은 숨이 정해진 횟수를 다 쓰는 순간 깊은 숨이 이어 받는다. jsdom은 스타일시트를 적용하지
 * 않으므로, 이 파일은 그 규칙 자체를 읽어 계약 셋을 지킨다 — 이어 받는 시각이 맞물린다,
 * 깊은 숨이 마지막 단계다(그 뒤에 세 번째가 없다), 값은 전부 토큰에서 온다.
 */

const CSS = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')

/** `@utility name { … }`의 본문. */
function utility(name: string): string {
  const at = CSS.indexOf(`@utility ${name} {`)
  expect(at).toBeGreaterThan(-1)
  const open = CSS.indexOf('{', at)
  const close = CSS.indexOf('}', open)
  return CSS.slice(open + 1, close).replace(/\s+/g, ' ')
}

describe('말린 모서리의 숨', () => {
  const art = utility('play-paper-corner-art')

  it('얕은 숨은 정해진 횟수만 쉰다', () => {
    expect(art).toContain(
      'corner-breath-light var(--play-corner-breath) ease-in-out var(--play-corner-breath-wait) var(--play-corner-breaths-light)',
    )
  })

  it('깊은 숨은 얕은 숨이 끝나는 바로 그 시각에 이어 받는다', () => {
    expect(art).toContain(
      'corner-breath-deep var(--play-corner-breath) ease-in-out calc(var(--play-corner-breath-wait) + var(--play-corner-breath) * var(--play-corner-breaths-light)) infinite',
    )
  })

  it('두 단계가 상한이다 — 세 번째 숨은 없다', () => {
    const breaths = CSS.match(/@keyframes corner-breath-[a-z]+/g) ?? []
    expect(breaths.sort()).toEqual(['@keyframes corner-breath-deep', '@keyframes corner-breath-light'])
  })

  it('숨이 클수록 더 벗겨진다 — 깊은 숨이 얕은 숨보다 크고, 둘 다 1보다 크다', () => {
    const light = Number(/--play-corner-breath-light:\s*([\d.]+);/.exec(CSS)?.[1])
    const deep = Number(/--play-corner-breath-deep:\s*([\d.]+);/.exec(CSS)?.[1])
    expect(light).toBeGreaterThan(1)
    expect(deep).toBeGreaterThan(light)
  })

  it('그림만 숨을 쉰다 — 판정(버튼 상자)은 움직이지 않는다', () => {
    expect(art).toContain('pointer-events: none')
    expect(utility('play-paper-corner')).not.toContain('animation')
  })
})
