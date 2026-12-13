import Kpi from '@/components/ui/Kpi'
import PrintButton from '@/components/ui/PrintButton'
import ActionList from './ActionList'
import { countPhrase, fill, num } from '@/lib/format'
import { daysPhrase } from '@/lib/due'
import { admin as t, common } from '@/lib/i18n'
import type { AdminOverviewView } from '@/lib/types'

const INACTIVE_DAYS = 5

export default function Overview({ view }: { view: AdminOverviewView }) {
  const cohort = view.cohorts[0]
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.overview.title}</h1>
          <p>{fill(t.overview.sub, { cohort: cohort?.name ?? '', students: countPhrase(view.students.active, common.studentCount), tracks: countPhrase(view.cohorts.length, common.trackCount), actions: num(view.actions.length) })}</p>
        </div>
        <PrintButton label={t.overview.report} className="btn btn-ghost ms-auto h-9 px-4 text-12.5" />
      </div>
      <div className="max-w-1040 flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-3.5">
          <Kpi label={t.overview.students.label} value={num(view.students.active)} of={fill(t.overview.students.of, { total: num(view.students.total) })}
            foot={fill(t.overview.students.foot, { inactive: num(view.students.inactiveFiveDays), days: daysPhrase(INACTIVE_DAYS) })} />
          <Kpi label={t.overview.late.label} value={num(view.lateSubmissions.count)}
            foot={fill(t.overview.late.foot, { tasks: num(view.lateSubmissions.tasks), days: daysPhrase(view.lateSubmissions.oldestDays) })} />
          <Kpi label={t.overview.due.label} value={num(view.duePayments.count)}
            foot={fill(t.overview.due.foot, { amount: num(view.duePayments.amount), currency: view.duePayments.currency })} />
        </div>
        <ActionList actions={view.actions} />
      </div>
    </>
  )
}
