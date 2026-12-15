import type { ReactNode } from 'react'
import Link from 'next/link'
import { auth as t } from '@/lib/i18n'
import './auth.css'

// Same faces and weights as the landing (app/page.tsx): the self-hosted copies stop at 700.
const FONTS =
  'https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@500;700;800&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap'

/**
 * The shell every auth screen shares, ported from the reference build (zero-to-auth.html):
 * the landing's header and wordmark, the form column, the photo panel and the footer.
 * Light only; auth.css pins the page colours whatever the app theme is.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font -- auth-only fonts, as on the landing */}
      <link rel="stylesheet" href={FONTS} />
      <div className="zero-to-auth">
        <section className="screen">
          <header className="site-header">
            <div className="container site-header__inner">
              <Link className="brand" href="/">
                <span className="brand__mark" aria-hidden="true" />
                Zero To
              </Link>
              <div className="header__actions">
                <Link className="link-quiet" href="/">{t.home}</Link>
              </div>
            </div>
          </header>
          <main className="auth">
            <div className="auth__form">
              <div className="auth__box">{children}</div>
            </div>
            <aside className="auth__panel">
              <figure className="auth__figure">
                <div className="auth__photo" role="img" aria-label={t.panel.photoAlt} />
              </figure>
              <div className="auth__panel-copy">
                <p className="eyebrow">{t.panel.eyebrow}</p>
                <h2>{t.panel.title}</h2>
                <p>{t.panel.text}</p>
              </div>
            </aside>
          </main>
          <footer className="auth__footer container">
            <span>{t.footer}</span>
            <Link className="link-quiet" href="/">{t.home}</Link>
          </footer>
        </section>
      </div>
    </>
  )
}
