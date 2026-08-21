import { describe, expect, it } from 'vitest'

import nextConfig from '../../../../next.config'

/**
 * 워커 스크립트 자체는 절대 캐시에 갇히면 안 된다.
 *
 * 브라우저는 `/sw.js`를 다시 받아 바이트가 달라졌을 때만 새 워커를 설치한다. 그 요청이
 * HTTP 캐시에서 조용히 해결되면 캐시 전략을 고쳐 배포해도 옛 워커가 계속 돈다 —
 * 되돌릴 방법이 사용자 쪽에 없는 유일한 고착 지점이라, 여기만 명시적으로 막는다.
 */

describe('/sw.js 응답 헤더', () => {
  it('tells the browser never to reuse the worker script without revalidating', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    const worker = rules.find((rule) => rule.source === '/sw.js')

    expect(worker).toBeDefined()
    const cacheControl = worker?.headers.find(
      (header) => header.key.toLowerCase() === 'cache-control',
    )
    expect(cacheControl?.value).toContain('no-cache')
  })
})
