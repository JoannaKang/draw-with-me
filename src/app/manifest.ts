import type { MetadataRoute } from 'next'

/**
 * 홈 화면에 추가된 「그려봐」 (4라운드 D · 오너 관찰 "그리는 영역이 작다").
 *
 * 사파리의 주소창과 탭 바는 iPad 가로에서 세로 100px 남짓을 가져간다. 무대의 높이는
 * "남은 자리 전부"로 계산되므로(`subjects/tracing`의 예산표) 그 크롬이 사라지면
 * 사라진 만큼이 그대로 종이가 된다 — 이 파일은 배포 편의가 아니라 그리는 면적이다.
 *
 * Next.js 16은 이 라우트를 `/manifest.webmanifest`로 내보내고 `<head>`의 링크도
 * 스스로 넣는다 (파일 규약 `app/manifest.ts`). iOS 쪽 메타(`apple-mobile-web-app-*`)는
 * 매니페스트가 아니라 `layout.tsx`의 `metadata.appleWebApp`이 담당한다.
 *
 * 색은 토큰 값이다 (`globals.css`의 `--color-paper`). 앱 프레임까지 크림이라야
 * 종이가 화면 끝까지 이어지고, 순백은 가이드라인이 금지한다 (톤앤매너 9장).
 * 문자열은 사전을 거치지 않는다 — 매니페스트는 화면이 아니라 설치 시점에 OS가 한 번
 * 읽는 정적 라우트이고, `layout.tsx`의 `applicationName`이 이미 같은 규칙이다.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '그려봐',
    short_name: '그려봐',
    description: '만 2세 아이를 위한 따라 그리기 · 색칠하기 놀이',
    start_url: '/',
    display: 'standalone',
    /* 아이는 iPad를 눕혀 놓고 그린다 — 무대의 7:5도 가로를 전제로 계산됐다. */
    orientation: 'landscape',
    background_color: '#f6f1e3',
    theme_color: '#f6f1e3',
    icons: [
      { src: '/icon-180.png', sizes: '180x180', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
