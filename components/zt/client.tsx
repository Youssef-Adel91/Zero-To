'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { probe } from '@/lib/zt/gate'

/** A field that asks one follow-up question while you write. Rules only, nothing leaves the browser. */
export function Probed({ name, probeKey, label, hint, value = '', long, required }: { name: string; probeKey: string; label: string; hint?: string; value?: string; long?: boolean; required?: boolean }) {
  const [text, setText] = useState(value)
  const [left, setLeft] = useState(Boolean(value))
  const question = left ? probe(probeKey, text) : null
  const common = { name, value: text, required, onBlur: () => setLeft(true), onChange: (e: { target: { value: string } }) => setText(e.target.value) }
  return (
    <label>
      {label}
      {hint ? <span className="hint">{hint}</span> : null}
      {long ? <textarea {...common} /> : <input {...common} />}
      {question ? <span className="probe" role="status">{question}</span> : null}
    </label>
  )
}

export function Submit({ children, value, className = 'btn', busy = 'ثانية واحدة…' }: { children: React.ReactNode; value?: string; className?: string; busy?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className={className} name="intent" value={value} disabled={pending}>
      {pending ? busy : children}
    </button>
  )
}
