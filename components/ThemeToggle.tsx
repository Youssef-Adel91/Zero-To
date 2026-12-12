'use client'

import { useEffect, useState } from 'react'
import Icon from '@/components/icons'
import { theme } from '@/lib/i18n'

/** Flips the dark class on <html> and remembers the choice. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'))
  }, [])

  function toggle() {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      /* storage can be blocked; the class still flips for this session */
    }
    setDark(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? theme.toLight : theme.toDark}
      className="w-9 h-9 border border-line rounded-[10px] bg-surface flex items-center justify-center text-muted"
    >
      <Icon name={dark ? 'sun' : 'moon'} size={17} />
    </button>
  )
}
