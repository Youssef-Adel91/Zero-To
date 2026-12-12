import common from '@/i18n/ar/common'
import { locale } from './i18n'
import { fill, num } from './format'

/** Arabic-aware day phrase: يوم واحد، يومين، 5 أيام، 12 يومًا. */
export function daysPhrase(count: number): string {
  if (locale === 'en') return count === 1 ? '1 day' : `${num(count)} days`
  if (count === 1) return 'يوم واحد'
  if (count === 2) return 'يومين'
  if (count <= 10) return `${num(count)} أيام`
  return `${num(count)} يومًا`
}

/** Same for hours, used by the review queue. */
export function hoursPhrase(count: number): string {
  if (locale === 'en') return count === 1 ? '1 hour' : `${num(count)} hours`
  if (count === 1) return 'ساعة'
  if (count === 2) return 'ساعتين'
  if (count <= 10) return `${num(count)} ساعات`
  return `${num(count)} ساعة`
}

/** Turns a signed day count into the shared due label. */
export function dueText(days: number): string {
  if (days === 0) return common.due.today
  return fill(days < 0 ? common.due.late : common.due.future, { days: daysPhrase(Math.abs(days)) })
}
