'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { landing as t } from '@/lib/i18n'

const TARGETS = [
  { key: 'student', href: '/student' },
  { key: 'trainer', href: '/trainer' },
  { key: 'admin', href: '/admin' },
] as const

const BUTTON: Record<string, string> = {
  hero: 'btn h-12 w-full px-7 text-[14px] sm:w-auto',
  header: 'btn btn-sm',
  footer: 'btn btn-ghost h-11 px-6',
}

export default function RolePicker({ variant = 'hero' }: { variant?: 'hero' | 'header' | 'footer' }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (variant === 'header' && window.location.hash === '#enter') setOpen(true)
  }, [variant])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <button type="button" className={BUTTON[variant]} onClick={() => setOpen(true)}>{t.nav.login}</button>
      {open ? createPortal(
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/55 backdrop-blur-sm p-3 sm:p-6" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-picker-title"
            className="w-full max-w-[540px] bg-surface text-ink border border-line rounded-[18px] shadow-card p-5 sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <h2 id="role-picker-title" className="font-display text-[22px] font-bold tracking-[-.4px]">{t.nav.pickTitle}</h2>
              <button type="button" autoFocus onClick={() => setOpen(false)} className="ms-auto text-[12px] font-semibold text-muted border border-line rounded-[8px] px-3 py-[5px]">
                {t.nav.close}
              </button>
            </div>
            <p className="text-[11.5px] text-muted leading-[1.8] mt-2">{t.nav.pickNote}</p>
            <div className="flex flex-col gap-2 mt-4">
              {TARGETS.map((target) => (
                <Link key={target.key} href={target.href} className="group flex items-center gap-3 bg-paper border border-line rounded-[12px] px-4 py-3 hover:border-teal hover:bg-teal-wash">
                  <span className="w-[8px] h-[8px] rounded-full bg-lime shrink-0" />
                  <span className="flex-1">
                    <b className="block text-[13px] font-bold">{t.roles[target.key].title}</b>
                    <span className="block text-[11.5px] text-muted leading-[1.7] mt-[2px]">{t.roles[target.key].body}</span>
                  </span>
                  <span className="text-[15px] text-teal-deep leading-none">←</span>
                </Link>
              ))}
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  )
}
