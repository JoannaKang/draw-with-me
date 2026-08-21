import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ServiceWorkerRegistrar } from '@/lib/offline/ServiceWorkerRegistrar'

/**
 * 레이아웃에 꽂히는 한 조각. 화면에는 아무것도 그리지 않고, 창이 다 뜬 뒤 워커를
 * 등록만 한다 — 오프라인 배너 같은 사용자 노출 문구는 없다 (무실패 원칙).
 */

function stubServiceWorker() {
  const register = vi.fn(async () => ({}) as ServiceWorkerRegistration)
  Object.defineProperty(window.navigator, 'serviceWorker', {
    value: { register },
    configurable: true,
  })
  return register
}

afterEach(() => {
  Reflect.deleteProperty(window.navigator, 'serviceWorker')
  vi.restoreAllMocks()
})

describe('ServiceWorkerRegistrar', () => {
  it('renders nothing at all', () => {
    stubServiceWorker()

    const { container } = render(<ServiceWorkerRegistrar enabled />)

    expect(container).toBeEmptyDOMElement()
  })

  it('registers the worker when enabled', () => {
    const register = stubServiceWorker()

    render(<ServiceWorkerRegistrar enabled />)

    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' })
  })

  it('stays out of the way when disabled — dev builds serve unhashed chunks', () => {
    const register = stubServiceWorker()

    render(<ServiceWorkerRegistrar enabled={false} />)

    expect(register).not.toHaveBeenCalled()
  })
})
