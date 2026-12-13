import type { Metadata } from 'next'
import './globals.css'
import { dir, locale } from '@/lib/i18n'

export const metadata: Metadata = {
  title: { default: 'Zero To · LMS', template: '%s · Zero To' },
  description: 'منصة Zero To لإدارة برنامج المؤسسين: مهام، جلسات، تسليمات، ومراجعات.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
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
