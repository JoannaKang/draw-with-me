import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

/**
 * 놀이 중 화면이 움직이지 않는다 (오너 실기기 관찰 1).
 *
 * 관찰: 아이가 펜을 대고 있으면 손날이 무대 좌우 여백에 얹힌다. 그 여백은
 * `touch-action`이 열려 있어 사파리가 제스처를 스크롤로 가져갔고, 페이지가 고무줄처럼
 * 튀면서 진행 중이던 펜 포인터에 `pointercancel`이 왔다 — 획이 거기서 끊겼다.
 *
 * 그래서 잠금은 무대 하나가 아니라 **놀이 화면 전체**에 있어야 한다. jsdom은
 * 스타일시트를 적용하지 않으므로 여기서 보는 것은 규칙 자체이고, 규칙이 실제로 어느
 * 화면에 붙는지는 `page.test.tsx`가 본다.
 */

const CSS = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')

describe('제스처 잠금 (4라운드 A)', () => {
  it('takes the rubber band off the document itself', () => {
    // 문서가 튀면 그 위의 무대도 함께 튄다 — html·body 양쪽이 필요하다.
    expect(CSS).toMatch(/html\s*\{[^}]*overscroll-behavior:\s*none/)
    expect(CSS).toMatch(/body\s*\{[^}]*overscroll-behavior:\s*none/)
  })

  it('has one utility that swallows pan and pinch for the whole play screen', () => {
    expect(CSS).toMatch(/@utility play-no-pan\s*\{[^}]*touch-action:\s*none/)
  })

  it('keeps the drawing surface locked as well — 잠금은 겹쳐도 무해하다', () => {
    expect(CSS).toMatch(/@utility play-tracing-surface\s*\{[^}]*touch-action:\s*none/)
  })
})
