import type { Metadata } from 'next'
import './globals.css'
import { dir, locale, meta } from '@/lib/i18n'

export const metadata: Metadata = {
  title: { default: 'Zero To · LMS', template: '%s · Zero To' },
  description: meta.description,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var q=new URLSearchParams(location.search).get('theme');var s=localStorage.getItem('theme');var d=q?q==='dark':s==='dark';if(d)document.documentElement.classList.add('dark');}catch(e){}})()",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
