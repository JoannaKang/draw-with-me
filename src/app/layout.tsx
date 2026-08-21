import type { Metadata, Viewport } from 'next'
import { Baloo_2, Gaegu, Jua } from 'next/font/google'
import type { ReactNode } from 'react'

import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { ServiceWorkerRegistrar } from '@/lib/offline/ServiceWorkerRegistrar'
import './globals.css'

/*
 * Decision 007. Jua carries the display voice — the roundest, heaviest Hangul
 * face Google Fonts ships — with Baloo 2 behind it so Latin titles ("Draw With
 * Me") keep the same chunky weight instead of falling back to a system face.
 * Gaegu is the body hand: pencil-written but with even counters, so a parent
 * can still read it at 14px.
 */
const jua = Jua({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-jua',
})

const baloo = Baloo_2({
  subsets: ['latin'],
  weight: ['600', '800'],
  display: 'swap',
  variable: '--font-baloo',
})

const gaegu = Gaegu({
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
  variable: '--font-gaegu',
})

export const metadata: Metadata = {
  title: '그려봐 · Draw With Me',
  description: '만 2세 아이를 위한 따라 그리기 · 색칠하기 놀이',
  applicationName: '그려봐',
  appleWebApp: {
    capable: true,
    title: '그려봐',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false, email: false, address: false },
  /* 홈 화면 아이콘 (4라운드 D). 매니페스트가 부르는 것과 같은 파일이라, 홈 화면에서든
     설치 프롬프트에서든 같은 크레용이 뜬다. 원본은 `public/icon.svg`. */
  icons: { apple: '/icon-180.png', icon: '/icon-512.png' },
  /*
   * Next 16은 `appleWebApp.capable`을 표준 이름 `mobile-web-app-capable`로 내보낸다
   * (애플 접두사 쪽은 폐기 예정). 사파리가 그 표준 이름을 읽는 것은 iPadOS 17.4부터라,
   * 그 아래 버전에서도 홈 화면 앱이 크롬 없이 열리도록 옛 이름을 함께 둔다 — 값이
   * 같으므로 두 이름이 어긋날 일은 없다.
   */
  other: { 'apple-mobile-web-app-capable': 'yes' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // A toddler resting a palm on the screen must not pinch-zoom the canvas away.
  maximumScale: 1,
  userScalable: false,
  // Lets the layout reach under the iPad's rounded corners and home indicator.
  viewportFit: 'cover',
  // Cream paper, matching --color-paper; pure white is banned by the guideline.
  themeColor: '#f6f1e3',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="ko"
      className={`h-full ${jua.variable} ${baloo.variable} ${gaegu.variable}`}
    >
      <body className="min-h-full">
        {/* 비행기에서도 앱이 열리도록 (6라운드 오프라인 트랙). 화면에는 아무것도
            그리지 않고, 프로덕션 빌드에서만 `public/sw.js`를 등록한다. */}
        <ServiceWorkerRegistrar />
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  )
}
