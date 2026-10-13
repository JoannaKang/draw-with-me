import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import ScenePage from '../dev/art/scene/page'
import { SCENES } from '@/lib/subjects/sceneArt'

/**
 * `/dev/art/scene` — 장면 검수대가 **도안 단위로** 장면을 가른다 (결정 076).
 *
 * 공룡 카테고리에 장면이 넉 장 생기면서 테마 하나에 장면이 여럿이 됐다. 테마로 열쇠를
 * 삼으면 넉 장이 같은 잘라내기 마스크 id를 나눠 쓰고(N17 — 배경이 엉뚱한 주인공 모양으로
 * 끊긴다), 종 장면은 혼자 볼 길이 없다. 검수대는 아이 화면과 같은 그림을 보여야 하므로
 * (`SceneLines`) 그 어긋남을 여기서 붙든다.
 */
describe('/dev/art/scene', () => {
  it('?slug=all — 아홉 장이 저마다의 자리와 마스크로 선다', async () => {
    const { container } = render(
      await ScenePage({ searchParams: Promise.resolve({ slug: 'all' }) }),
    )

    const boards = Array.from(container.querySelectorAll('svg[data-testid^="scene-"]'))
    expect(boards).toHaveLength(SCENES.length)
    expect(new Set(boards.map((one) => one.getAttribute('data-testid'))).size).toBe(
      SCENES.length,
    )

    const masks = Array.from(container.querySelectorAll('mask')).map((one) => one.id)
    expect(masks).toHaveLength(SCENES.length)
    expect(new Set(masks).size).toBe(SCENES.length)
  })

  it('?slug=all — 이름표에 도안이 함께 적힌다 (공룡 넉 장이 구분된다)', async () => {
    const { container } = render(
      await ScenePage({ searchParams: Promise.resolve({ slug: 'all' }) }),
    )

    expect(container.textContent).toContain('dinosaur/stegosaurus')
    expect(container.textContent).toContain('dinosaur/plain')
  })
})
