import Image from 'next/image'
import Link from 'next/link'
import { landing as t } from '@/lib/i18n'

/**
 * The public landing page, ported from the owner's reference build
 * (zero-to-landing.html). Markup and class names follow the reference one to one;
 * its stylesheet lives in app/landing.css, scoped under .zero-to-landing.
 * No client JavaScript: the FAQ is native details/summary.
 *
 * Routes: /assess (signed-in students only; middleware sends a visitor to
 * /login?mode=signup&next=/assess), /login, /login?mode=signup.
 */

const ROUTES = { assess: '/assess', signIn: '/login', signUp: '/login?mode=signup' }

const WHO_ICONS = {
  code: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 8 5 12l4 4" />
      <path d="m15 8 4 4-4 4" />
    </svg>
  ),
  flag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21V4" />
      <path d="M12 4h7l-1.5 3L19 10h-7" />
    </svg>
  ),
  team: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17.5" cy="9.5" r="2.2" />
      <path d="M15.8 20c.1-2.4 1.3-4.3 3.4-4.8" />
    </svg>
  ),
}

export default function Landing() {
  return (
    <div className="zero-to-landing">
      <a className="skip-link" href="#main">{t.skip}</a>

      <header className="site-header">
        <div className="container site-header__inner">
          <a className="brand" href="#top"><span className="brand__mark" aria-hidden="true" />Zero To</a>
          <nav className="nav" aria-label={t.nav.label}>
            {t.nav.links.map((link) => (
              <a key={link.href} href={link.href}>{link.label}</a>
            ))}
          </nav>
          <div className="header__actions">
            <Link className="link-quiet" href={ROUTES.signIn}>{t.nav.signIn}</Link>
            <Link className="btn btn--solid" href={ROUTES.signUp}>{t.nav.signUp}</Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ============ HERO ============ */}
        <section className="hero" id="top">
          <div className="hero__grid">
            <div className="hero__copy">
              <p className="eyebrow">{t.hero.eyebrow}</p>
              <h1 className="hero__title">{t.hero.title1}<span>{t.hero.title2}</span></h1>
              <p className="hero__lead">{t.hero.lead}</p>
              <div className="hero__actions">
                <Link className="btn btn--primary btn--lg" href={ROUTES.assess}>{t.hero.cta}</Link>
              </div>
            </div>
            <figure className="hero__figure">
              <Image className="hero__photo" src="/hero.jpg" alt={t.hero.photoAlt} fill priority
                sizes="(max-width: 900px) 100vw, 50vw" />
            </figure>
          </div>

          <div className="stats">
            <div className="container">
              <div className="stats__grid">
                {t.stats.map((stat, index) => (
                  <div className="stat" key={index}>
                    <b className="stat__num">{stat.value}</b>
                    <span className="stat__label">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============ FREE ASSESSMENT ============ */}
        <section className="section" id="assess">
          <div className="container assess__grid">
            <div className="assess__copy">
              <p className="eyebrow">{t.assess.eyebrow}</p>
              <h2>{t.assess.title}</h2>
              <p className="lead">{t.assess.lead}</p>

              <ol className="steps">
                {t.assess.steps.map((step, index) => (
                  <li className="step" key={index}>
                    <span className="step__num">{index + 1}</span>
                    <span className="step__text">{step}</span>
                  </li>
                ))}
              </ol>

              <div className="btn-row">
                <Link className="btn btn--primary" href={ROUTES.assess}>{t.assess.cta}</Link>
                <a className="btn btn--ghost" href="#how">{t.assess.secondary}</a>
              </div>
            </div>

            <aside className="preview" aria-label={t.assess.preview.ariaLabel}>
              <div className="preview__top">
                <span className="preview__label">{t.assess.preview.label}</span>
                <span className="preview__subject">{t.assess.preview.subject}</span>
              </div>
              <p className="preview__score"><b>{t.assess.preview.score}</b><span>{t.assess.preview.scoreNote}</span></p>
              <div className="preview__bar"><i /></div>
              <ol className="preview__gaps">
                {t.assess.preview.gaps.map((gap, index) => (
                  <li className="preview__gap" key={index}><b>{index + 1}</b><span>{gap}</span></li>
                ))}
              </ol>
              <p className="preview__foot">{t.assess.preview.foot}</p>
            </aside>
          </div>
        </section>

        {/* ============ HOW IT WORKS ============ */}
        <section className="section" id="how">
          <div className="container">
            <div className="section__head">
              <h2>{t.how.title}</h2>
              <p className="lead">{t.how.lead}</p>
            </div>
            <div className="how__grid">
              {t.how.steps.map((step) => (
                <article className="how__item" key={step.n}>
                  <span className="how__num">{step.n}</span>
                  <h3 className="how__title">{step.title}</h3>
                  <p className="how__text">{step.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ MENTOR BAND ============ */}
        <section className="section--ink band" id="review">
          <div className="band__grid">
            <div className="band__copy">
              <p className="eyebrow">{t.band.eyebrow}</p>
              <h2>{t.band.title}</h2>
              <p className="lead">{t.band.lead}</p>
            </div>
            <figure className="band__figure">
              <Image className="band__photo" src="/mentor-band.jpg" alt={t.band.photoAlt} fill
                sizes="(max-width: 900px) 100vw, 50vw" />
            </figure>
          </div>
        </section>

        {/* ============ WHO IT'S FOR ============ */}
        <section className="section" id="who">
          <div className="container">
            <div className="section__head">
              <h2>{t.who.title}</h2>
              <p className="lead">{t.who.lead}</p>
            </div>
            <div className="who__grid">
              {t.who.items.map((item) => (
                <article className="card" key={item.title}>
                  <span className="card__icon" aria-hidden="true">{WHO_ICONS[item.icon]}</span>
                  <h3 className="card__title">{item.title}</h3>
                  <p className="card__text">{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section className="section" id="faq">
          <div className="container faq-layout">
            <div className="section__head">
              <h2>{t.faq.title}</h2>
              <p className="lead">{t.faq.lead}</p>
            </div>
            <div className="faq">
              {t.faq.items.map((item) => (
                <details className="faq__item" key={item.q}>
                  <summary>{item.q}<span className="faq__mark" aria-hidden="true" /></summary>
                  <p className="faq__answer">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer__grid">
            <div className="footer__brand">
              <a className="brand" href="#top"><span className="brand__mark" aria-hidden="true" />Zero To</a>
              <p className="footer__meta"><span>{t.footer.meta}</span></p>
            </div>
            <div className="footer__actions">
              <Link className="link-quiet" href={ROUTES.signIn}>{t.nav.signIn}</Link>
              <Link className="btn btn--secondary" href={ROUTES.assess}>{t.footer.cta}</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
