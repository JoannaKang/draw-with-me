import { isValidElement, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ServiceWorkerRegistrar } from '@/lib/offline/ServiceWorkerRegistrar'

/**
 * 등록 조각이 실제로 레이아웃에 매달려 있는가. 붙어 있지 않으면 워커는 영원히
 * 설치되지 않고, 오프라인 지원 전체가 조용히 없는 기능이 된다.
 */

vi.mock('next/font/google', () => {
  const face = (variable: string) => () => ({ variable, className: variable })
  return {
    Jua: face('--font-jua'),
    Baloo_2: face('--font-baloo'),
    Gaegu: face('--font-gaegu'),
  }
})

function contains(node: ReactNode, type: unknown): boolean {
  if (Array.isArray(node)) return node.some((child) => contains(child, type))
  if (!isValidElement(node)) return false
  if (node.type === type) return true
  const { children } = node.props as { children?: ReactNode }
  return contains(children, type)
}

describe('루트 레이아웃', () => {
  it('mounts the service worker registrar on every screen', async () => {
    const { default: RootLayout } = await import('@/app/layout')

    const tree = RootLayout({ children: null })

    expect(contains(tree, ServiceWorkerRegistrar)).toBe(true)
  })
})
