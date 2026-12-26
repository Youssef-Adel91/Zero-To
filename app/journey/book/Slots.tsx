'use client'

import { useState } from 'react'
import { Submit } from '@/components/zt/client'
import { dayParts, slotLabel, timeLabel } from '@/lib/zt/slots'
import { bookCall } from '../actions'

export default function Slots({ slots }: { slots: string[] }) {
  const days = [...new Set(slots.map((s) => dayParts(s).day))]
  const [day, setDay] = useState(days[0])
  const [slot, setSlot] = useState(slots[0])
  return (
    <form action={bookCall}>
      <input type="hidden" name="slot" value={slot} />
      <div className="dates">
        {days.map((d) => {
          const first = slots.find((s) => dayParts(s).day === d)!
          const on = d === day
          return (
            <button key={d} type="button" className={`btn ${on ? '' : 'quiet'}`} style={{ flexDirection: 'column', gap: 0, minHeight: 76, padding: 8 }} aria-pressed={on} onClick={() => { setDay(d); setSlot(first) }}>
              <span style={{ fontSize: 12, fontWeight: 500 }}>{dayParts(first).weekday}</span>
              <span style={{ fontSize: 21 }}>{dayParts(first).number}</span>
            </button>
          )
        })}
      </div>
      {slots.filter((s) => dayParts(s).day === day).map((s) => (
        <button key={s} type="button" className="btn quiet block" style={s === slot ? { border: '2px solid var(--primary)' } : undefined} aria-pressed={s === slot} onClick={() => setSlot(s)}>{timeLabel(s)}</button>
      ))}
      <p className="small muted">المواعيد بتوقيت القاهرة.</p>
      <div className="bottom"><Submit className="btn block">أكّد {slotLabel(slot)}</Submit></div>
    </form>
  )
}
