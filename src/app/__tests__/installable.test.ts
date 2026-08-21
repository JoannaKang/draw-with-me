import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

/**
 * 홈 화면에서 사파리 크롬 없이 열린다 (4라운드 D · 오너 관찰 "영역이 작다").
 *
 * 주소창과 탭 바가 iPad 가로에서 가져가는 세로는 무대 예산에서 그대로 빠진다 —
 * 무대 높이는 "남은 자리 전부"이므로(`subjects/tracing`의 계산) 크롬이 사라지면
 * 그만큼이 종이가 된다. 그래서 이것은 배포 옵션이 아니라 그리는 면적의 문제다.
 *
 * 코드에서 확인할 수 있는 것은 여기까지다: 매니페스트가 유효하고, 아이콘 파일이
 * 실제로 있고, 메타가 standalone을 요청한다. 홈 화면에 추가했을 때 정말 크롬 없이
 * 열리는지는 실기기에서 오너가 본다.
 */

vi.mock('next/font/google', () => {
  const face = (variable: string) => () => ({ variable, className: variable })
  return {
    Jua: face('--font-jua'),
    Baloo_2: face('--font-baloo'),
    Gaegu: face('--font-gaegu'),
  }
})

/** 크림 종이 — `globals.css`의 `--color-paper`. 순백은 가이드라인 금지 (톤앤매너 9장). */
const PAPER = '#f6f1e3'

const publicFile = (name: string) => readFileSync(join(process.cwd(), 'public', name))

/** PNG 헤더의 IHDR — 8바이트 서명 뒤 길이·타입, 그리고 폭·높이가 각각 4바이트. */
function pngSize(bytes: Buffer): { width: number; height: number; png: boolean } {
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  return { png, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

describe('웹 앱 매니페스트', () => {
  it('asks for a full-screen landscape app called 그려봐', async () => {
    const { default: manifest } = await import('@/app/manifest')
    const built = manifest()

    expect(built.name).toBe('그려봐')
    expect(built.short_name).toBe('그려봐')
    expect(built.start_url).toBe('/')
    // 사파리 크롬 없이 — 이것 하나가 이 파일의 목적이다.
    expect(built.display).toBe('standalone')
    // 아이는 iPad를 가로로 눕혀 놓고 그린다 (CLAUDE.md 실행 환경).
    expect(built.orientation).toBe('landscape')
  })

  it('paints the app frame in the paper colour, not white', async () => {
    const { default: manifest } = await import('@/app/manifest')
    const built = manifest()

    expect(built.background_color).toBe(PAPER)
    expect(built.theme_color).toBe(PAPER)
  })

  it('names icons that are really there, at the sizes it claims', async () => {
    const { default: manifest } = await import('@/app/manifest')
    const icons = manifest().icons ?? []

    expect(icons.length).toBeGreaterThan(0)

    for (const icon of icons) {
      expect(icon.src.startsWith('/')).toBe(true)
      const file = pngSize(publicFile(icon.src.slice(1)))

      expect(file.png).toBe(true)
      expect(`${file.width}x${file.height}`).toBe(icon.sizes)
      expect(icon.type).toBe('image/png')
    }

    // 홈 화면 아이콘 하나와 스플래시·스토어용 큰 것 하나.
    expect(icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(['180x180', '512x512']),
    )
  })
})

describe('레이아웃 메타 — 홈 화면에 추가했을 때', () => {
  it('tells iOS the app runs without the browser chrome', async () => {
    const { metadata } = await import('@/app/layout')
    const appleWebApp = metadata.appleWebApp

    expect(appleWebApp).toMatchObject({
      capable: true,
      title: '그려봐',
      statusBarStyle: 'black-translucent',
    })

    // Next 16이 내보내는 이름은 표준 쪽(`mobile-web-app-capable`)이다. 사파리가 그
    // 이름을 읽는 것은 iPadOS 17.4부터라 애플의 옛 이름도 함께 둔다.
    expect(metadata.other).toMatchObject({ 'apple-mobile-web-app-capable': 'yes' })
  })

  it('hands the same apple touch icon the manifest names', async () => {
    const { metadata } = await import('@/app/layout')
    const { default: manifest } = await import('@/app/manifest')

    const apple = metadata.icons as { apple?: string } | undefined
    const named = (manifest().icons ?? []).map((icon) => icon.src)

    expect(apple?.apple).toBeDefined()
    expect(named).toContain(apple?.apple)
  })

  it('keeps the browser frame the same cream as the manifest', async () => {
    const { viewport } = await import('@/app/layout')

    expect(viewport.themeColor).toBe(PAPER)
    // 아이 손바닥이 화면에 얹혀도 확대되지 않는다 (관찰 1과 같은 이유).
    expect(viewport.maximumScale).toBe(1)
    expect(viewport.userScalable).toBe(false)
    expect(viewport.viewportFit).toBe('cover')
  })
})
