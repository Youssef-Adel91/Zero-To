'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import Icon, { Mark } from '@/components/icons'
import { landing as t } from '@/lib/i18n'
import RolePicker from './RolePicker'

/**
 * The public header. It stays at the top on scroll (sticky, so it holds its own
 * space and never covers the page), with sign-in as a quiet link and the free
 * assessment as the one solid action. Below md the links fold into a menu.
 */
export default function Header() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 max-w-1180 items-center gap-8 px-5">
        <Link href="/" aria-label={t.nav.home} className="ui-link shrink-0 gap-2.5 text-ink">
          <Mark size={28} />
          <bdi dir="ltr" className="font-display text-lead font-bold">Zero To</bdi>
        </Link>

        <nav aria-label={t.nav.menu} className="hidden items-center gap-6 md:flex">
          {t.nav.links.map((link) => (
            <a key={link.href} href={link.href} className="ui-link text-cap">{link.label}</a>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2 sm:gap-4">
          <Link href="/login" className="ui-link hidden px-1 text-cap sm:inline-flex">{t.nav.signIn}</Link>
          <Link href="/assess" className="ui-btn ui-btn-primary ui-btn-sm">{t.nav.cta}</Link>
          <button
            type="button"
            className="ui-btn ui-btn-ghost ui-btn-sm w-9 px-0 md:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? t.nav.closeMenu : t.nav.menu}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      {open ? (
        <div id="site-menu" className="border-t border-line bg-paper md:hidden">
          <nav aria-label={t.nav.menu} className="mx-auto flex max-w-1180 flex-col px-5 py-3">
            {t.nav.links.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setOpen(false)}
                className="ui-link h-12 border-b border-linesoft text-body text-ink">
                {link.label}
              </a>
            ))}
            <div className="flex flex-col gap-2 pb-2 pt-4">
              <Link href="/login" className="ui-btn ui-btn-secondary ui-btn-md w-full">{t.nav.signIn}</Link>
              <RolePicker label={t.nav.signUp} className="ui-btn ui-btn-ghost ui-btn-md w-full" />
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  )
}
