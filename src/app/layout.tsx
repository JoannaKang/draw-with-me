import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import './globals.css'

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
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // A toddler resting a palm on the screen must not pinch-zoom the canvas away.
  maximumScale: 1,
  userScalable: false,
  // Lets the layout reach under the iPad's rounded corners and home indicator.
  viewportFit: 'cover',
  themeColor: '#ffffff',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full">
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  )
}
