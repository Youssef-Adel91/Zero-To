import Kpi from '@/components/ui/Kpi'
import PaymentRows from './PaymentRows'
import { fill, num, plural } from '@/lib/format'
import { daysPhrase } from '@/lib/due'
import { payments as t } from '@/lib/i18n'
import type { PaymentsView } from '@/lib/types'

function invoices(count: number): string {
  return plural(count, {
    one: t.invoiceCount.one,
    two: t.invoiceCount.two,
    few: fill(t.invoiceCount.few, { n: num(count) }),
    many: fill(t.invoiceCount.many, { n: num(count) }),
  })
}

export default function Payments({ view }: { view: PaymentsView }) {
  const overdue = view.rows.filter((row) => row.state === 'overdue')
  const paid = view.rows.filter((row) => row.state === 'paid')
  const cohort = view.rows[0]?.cohortName ?? ''
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { cohort, students: plural(view.rows.length, { one: t.studentCount.one, two: t.studentCount.two, few: fill(t.studentCount.few, { n: num(view.rows.length) }), many: fill(t.studentCount.many, { n: num(view.rows.length) }) }), amount: num(view.rows[0]?.amount ?? 0), currency: view.currency })}</p>
        </div>
      </div>
      <div className="max-w-[1040px] flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-[14px]">
          <Kpi label={t.collected.label} value={num(view.collected)} foot={fill(t.collected.foot, { n: num(paid.length) })} />
          <Kpi label={t.due.label} value={num(view.outstanding)}
            foot={overdue.length ? fill(t.due.foot, { invoices: invoices(overdue.length), days: daysPhrase(Math.max(...overdue.map((row) => row.daysOverdue))) }) : t.schedule.foot} />
          <Kpi label={t.schedule.label} value={num(overdue.length)}
            foot={overdue.length ? fill(t.schedule.some, { invoices: invoices(overdue.length) }) : t.schedule.foot} />
        </div>
        <PaymentRows rows={view.rows} />
      </div>
    </>
  )
}
