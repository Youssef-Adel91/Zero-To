import type { Metadata } from 'next'
import { Noto_Kufi_Arabic, Noto_Sans_Arabic } from 'next/font/google'
import './globals.css'
import { dir, locale } from '@/lib/i18n'

const sans = Noto_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-sans', display: 'swap' })
const display = Noto_Kufi_Arabic({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-display', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Zero To · LMS', template: '%s · Zero To' },
  description: 'منصة Zero To لإدارة برنامج المؤسسين: مهام، جلسات، تسليمات، ومراجعات.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={locale} dir={dir} className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var q=new URLSearchParams(location.search).get('theme');var s=localStorage.getItem('theme');var d=q?q==='dark':s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}})()",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
