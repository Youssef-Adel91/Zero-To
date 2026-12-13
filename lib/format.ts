/** All date and number formatting. No screen formats a value itself. */
const TIME_ZONE = 'Africa/Cairo'
const LOCALE = 'ar-EG-u-nu-latn'

const numberFormat = (digits: number) =>
  new Intl.NumberFormat(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits })

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, ...options })

export const DAY_MS = 86_400_000

export function num(value: number, digits = 0): string {
  return numberFormat(digits).format(Number(value) || 0)
}

/** One decimal, the score format used across the LMS (6.0). */
export function score(value: number): string {
  return num(value, 1)
}

export function pct(value: number): string {
  return `${num(Math.round(Number(value) || 0))}%`
}

export function dayMonth(iso: string): string {
  return dateFormat({ day: 'numeric', month: 'long' }).format(new Date(iso))
}

export function weekdayDate(iso: string): string {
  return dateFormat({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso)).replace('،', '')
}

export function monthYear(iso: string): string {
  return dateFormat({ month: 'long', year: 'numeric' }).format(new Date(iso))
}

export function clock(iso: string): string {
  return dateFormat({ hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso))
}

export function dayMonthClock(iso: string): string {
  return `${dayMonth(iso)} · ${clock(iso)}`
}

function startOfDay(value: Date): Date {
  const copy = new Date(value)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export function daysUntil(iso: string, now: Date = new Date()): number {
  return Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(now).getTime()) / DAY_MS)
}

export function mean(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

/** File size from kilobytes: 840 KB, 2.4 MB. Units come from i18n common.size. */
export function fileSize(kb: number, units: { kb: string; mb: string }): string {
  return kb >= 1024 ? fill(units.mb, { n: num(kb / 1024, 1) }) : fill(units.kb, { n: num(kb) })
}

/** Replaces {placeholders} in an i18n template. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match: string, key: string) =>
    vars[key] === undefined || vars[key] === null ? '' : String(vars[key]),
  )
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.replace(/^(م\.|د\.)$/, '')[0])
    .join('')
}

/** mm:ss countdown from a number of seconds. */
export function countdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

/** Picks the Arabic form for a count and fills its {n}. */
export function countPhrase(count: number, forms: { one: string; two: string; few: string; many: string }): string {
  return plural(count, {
    one: forms.one,
    two: forms.two,
    few: fill(forms.few, { n: num(count) }),
    many: fill(forms.many, { n: num(count) }),
  })
}

/** Arabic-aware count label: 1 طالب, 2 طالبان, 4 طلاب, 11 طالبًا. */
export function plural(count: number, forms: { one: string; two: string; few: string; many: string }): string {
  if (count === 1) return forms.one
  if (count === 2) return forms.two
  if (count >= 3 && count <= 10) return forms.few
  return forms.many
}
