import StatusChip, { type ChipKind } from '@/components/ui/StatusChip'
import { dayMonth, fill, num } from '@/lib/format'
import { daysPhrase } from '@/lib/due'
import { payments as t } from '@/lib/i18n'
import type { PaymentRow } from '@/lib/types'

const CHIP: Record<PaymentRow['state'], ChipKind> = { paid: 'paid', due: 'due', overdue: 'overdue' }

function stateLabel(row: PaymentRow): string {
  if (row.state === 'overdue') return fill(t.state.overdue, { days: daysPhrase(row.daysOverdue) })
  return t.state[row.state]
}

export default function PaymentRows({ rows }: { rows: PaymentRow[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="card-h"><h2>{t.invoices}</h2></div>
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-3 px-5 py-3.5 border-b border-linesoft last:border-b-0">
          <div className="flex-1">
            <b className="block text-12.5 font-bold">{row.studentName}</b>
            <span className="block text-11 text-muted mt-0.75">{fill(t.meta, { period: row.period, no: row.invoiceNo })}</span>
          </div>
          <StatusChip kind={CHIP[row.state]} label={stateLabel(row)} />
          <span className="w-32.5 flex-none text-11.5 text-muted text-end">
            <bdi>{fill(row.paidAt ? t.paidAt : t.dueAt, { date: dayMonth(row.paidAt ?? row.dueAt) })}</bdi>
          </span>
          <span className="w-21.5 flex-none text-12.5 font-bold text-end"><bdi>{num(row.amount)}</bdi></span>
          <span className="w-13 flex-none text-11.5 font-semibold text-teal-deep text-end">{t.open}</span>
        </div>
      ))}
    </div>
  )
}
