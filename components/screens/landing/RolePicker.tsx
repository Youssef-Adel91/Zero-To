'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { landing as t } from '@/lib/i18n'
import RoleCard from './RoleCard'
import { ROLE_KEYS, isDemo } from './roles'

/**
 * The role screen («انت مين؟»): a button that opens a dialog with the three roles.
 * Each choice says what it does before it is pressed. #enter in the URL opens the
 * instance marked openOnHash, so a link can land on it.
 */
export default function RolePicker({ label, className, openOnHash = false, onOpen }: {
  label: string
  className: string
  openOnHash?: boolean
  onOpen?: () => void
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (openOnHash && window.location.hash === '#enter') setOpen(true)
  }, [openOnHash])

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
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => { onOpen?.(); setOpen(true) }}>{label}</button>
      {open ? createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-3 sm:items-center sm:p-6" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-picker-title"
            aria-describedby="role-picker-note"
            className="max-h-full w-full max-w-560 overflow-y-auto rounded-18 border border-line bg-surface p-5 text-ink shadow-card sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <h2 id="role-picker-title" className="font-display text-h3 font-bold">{t.nav.pickTitle}</h2>
              <button type="button" autoFocus onClick={() => setOpen(false)} className="ui-btn ui-btn-secondary ui-btn-sm ms-auto">
                {t.nav.close}
              </button>
            </div>
            <p id="role-picker-note" className="mt-2 text-cap text-muted">{isDemo ? t.nav.pickDemo : t.nav.pickNote}</p>
            <div className="mt-5 flex flex-col gap-3">
              {ROLE_KEYS.map((role) => <RoleCard key={role} role={role} layout="row" onPick={() => setOpen(false)} />)}
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  )
}
