/** Call slots are typed by the founder, one per line: "2026-12-28 19:00". */
const parse = (slot: string) => {
  const m = slot.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})$/)
  if (!m) return null
  const date = new Date(`${m[1]}T12:00:00Z`)
  return Number.isNaN(date.getTime()) ? null : { day: m[1], date, hour: Number(m[2]), minute: m[3] }
}

export const timeLabel = (slot: string) => {
  const p = parse(slot)
  if (!p) return slot
  return `${(p.hour % 12 || 12).toLocaleString('ar-EG')}:${Number(p.minute).toLocaleString('ar-EG', { minimumIntegerDigits: 2 })} ${p.hour < 12 ? 'ص' : 'م'}`
}
export const dayParts = (slot: string) => {
  const p = parse(slot)
  return p ? { day: p.day, weekday: p.date.toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'UTC' }), number: p.date.getUTCDate().toLocaleString('ar-EG') } : { day: slot, weekday: '', number: slot }
}
export const slotLabel = (slot: string) => {
  const p = parse(slot)
  return p ? `${dayParts(slot).weekday} ${dayParts(slot).number}، ${timeLabel(slot)}` : slot
}
