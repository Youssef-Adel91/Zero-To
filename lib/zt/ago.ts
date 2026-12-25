/** "من ٣ أيام" style age, for the staff tables. */
export function ago(iso: string | null): string {
  if (!iso) return '—'
  const hours = Math.floor((Date.now() - Date.parse(iso)) / 3_600_000)
  const rtf = new Intl.RelativeTimeFormat('ar-EG', { numeric: 'auto' })
  if (Number.isNaN(hours)) return '—'
  return hours < 24 ? rtf.format(-Math.max(0, hours), 'hour') : rtf.format(-Math.floor(hours / 24), 'day')
}
