'use client'

import { useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { probe } from '@/lib/zt/gate'

export function Submit({ children, value, className = 'btn', busy = 'ثانية واحدة…', name = 'intent' }: { children: React.ReactNode; value?: string; className?: string; busy?: string; name?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className={className} name={value === undefined ? undefined : name} value={value} disabled={pending}>
      {pending ? busy : children}
    </button>
  )
}

type Spec = { name: string; probeKey: string; label: string; value?: string; long?: boolean; help?: string; placeholder?: string }

/**
 * Gate fields with one follow-up question under them. Rules only (lib/zt/gate),
 * nothing leaves the browser, and it never writes the answer.
 */
export function Asked({ fields }: { fields: Spec[] }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.value ?? ''])))
  const [left, setLeft] = useState<Record<string, boolean>>(() => Object.fromEntries(fields.map((f) => [f.name, Boolean(f.value)])))
  const [ignored, setIgnored] = useState<string[]>([])
  const refs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({})
  const open = fields
    .filter((f) => left[f.name])
    .map((f) => ({ name: f.name, question: probe(f.probeKey, values[f.name]) }))
    .find((q) => q.question && !ignored.includes(q.name))
  return (
    <>
      {fields.map((f) => {
        const common = {
          name: f.name,
          value: values[f.name],
          placeholder: f.placeholder,
          ref: (el: HTMLInputElement | HTMLTextAreaElement | null) => { refs.current[f.name] = el },
          onBlur: () => setLeft((s) => ({ ...s, [f.name]: true })),
          onChange: (e: { target: { value: string } }) => setValues((s) => ({ ...s, [f.name]: e.target.value })),
        }
        return (
          <label key={f.name} className="f">
            {f.label}
            {f.long ? <textarea {...common} /> : <input {...common} />}
            {f.help ? <span className="help">{f.help}</span> : null}
          </label>
        )
      })}
      {open ? (
        <div className="card tint stack s" role="status">
          <p className="teal" style={{ fontWeight: 600, fontSize: 14 }}>سؤال من المساعد</p>
          <p>{open.question}</p>
          <div className="row">
            <button type="button" className="btn quiet sm" onClick={() => refs.current[open.name]?.focus()}>أضيف التفاصيل</button>
            <button type="button" className="btn plain sm" onClick={() => setIgnored((s) => [...s, open.name])}>تجاهل</button>
          </div>
        </div>
      ) : null}
    </>
  )
}

/** An editable table: one input per cell, "add row" without a round trip. */
export function Rows({ name, columns, rows, min, readOnly, choices, addLabel = 'أضيف صف' }: { name: string; columns: string[]; rows: string[][]; min: number; readOnly?: boolean; choices?: Record<number, string[]>; addLabel?: string }) {
  const [count, setCount] = useState(readOnly ? rows.length : Math.min(80, Math.max(Math.min(min, 5), rows.length + 1)))
  return (
    <div className="stack s">
      <div className="tablecard">
        <table>
          <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: count }, (_, i) => (
              <tr key={i}>
                {columns.map((col, c) => {
                  const common = { name: `r.${name}.${i}.${c}`, defaultValue: rows[i]?.[c] ?? '', 'aria-label': `${col}، صف ${i + 1}` }
                  return (
                    <td key={col} className={c === 0 ? 'strong' : undefined}>
                      {choices?.[c] ? (
                        <select {...common} disabled={readOnly}><option value="">—</option>{choices[c].map((o) => <option key={o}>{o}</option>)}</select>
                      ) : (
                        <input {...common} readOnly={readOnly} />
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {readOnly ? null : (
        <div className="row between">
          <span className="small muted">{rows.length.toLocaleString('ar-EG')} متسجّلين من {min.toLocaleString('ar-EG')}</span>
          <button type="button" className="btn quiet sm" onClick={() => setCount((n) => Math.min(80, n + 1))} disabled={count >= 80}>{addLabel}</button>
        </div>
      )}
    </div>
  )
}
