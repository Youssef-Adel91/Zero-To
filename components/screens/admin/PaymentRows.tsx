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
        <div key={row.id} className="flex items-center gap-3 px-5 py-[14px] border-b border-linesoft last:border-b-0">
          <div className="flex-1">
            <b className="block text-[12.5px] font-bold">{row.studentName}</b>
            <span className="block text-[11px] text-muted mt-[3px]">{fill(t.meta, { period: row.period, no: row.invoiceNo })}</span>
          </div>
          <StatusChip kind={CHIP[row.state]} label={stateLabel(row)} />
          <span className="w-[130px] flex-none text-[11.5px] text-muted text-left">
            <bdi>{fill(row.paidAt ? t.paidAt : t.dueAt, { date: dayMonth(row.paidAt ?? row.dueAt) })}</bdi>
          </span>
          <span className="w-[86px] flex-none text-[12.5px] font-bold text-left"><bdi>{num(row.amount)}</bdi></span>
          <span className="w-[52px] flex-none text-[11.5px] font-semibold text-teal-deep text-left">{t.open}</span>
        </div>
      ))}
    </div>
  )
}
