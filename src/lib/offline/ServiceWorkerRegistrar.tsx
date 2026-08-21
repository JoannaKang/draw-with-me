'use client'

import { useEffect } from 'react'

import { registerServiceWorker } from './registerServiceWorker'

/**
 * 레이아웃에 매다는 한 조각. 화면에는 아무것도 그리지 않는다.
 *
 * 개발 서버에서는 등록하지 않는다(`enabled` 기본값). `next dev`가 내보내는 청크 URL에는
 * 내용 해시가 없어서, 워커의 "정적 자산 = 캐시 먼저" 규칙이 방금 고친 코드를 옛 번들로
 * 덮어 버린다. 오프라인 동작의 기준은 어차피 프로덕션 빌드다.
 */
export function ServiceWorkerRegistrar({
  enabled = process.env.NODE_ENV === 'production',
}: {
  enabled?: boolean
}) {
  useEffect(() => {
    if (!enabled) return
    return registerServiceWorker(window)
  }, [enabled])

  return null
}
