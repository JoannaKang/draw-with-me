import type { Metadata, Viewport } from 'next'
import { Baloo_2, Gaegu, Jua } from 'next/font/google'
import type { ReactNode } from 'react'

import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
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
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  )
}
