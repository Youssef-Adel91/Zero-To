import StatusChip from '@/components/ui/StatusChip'
import { dayMonth, fill, initials, num, score } from '@/lib/format'
import { daysPhrase } from '@/lib/due'
import { cohort as t } from '@/lib/i18n'
import type { CohortStudentRow } from '@/lib/types'

export default function CohortTable({ students }: { students: CohortStudentRow[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-baseline gap-3 px-5 py-3.5 border-b border-linesoft">
        <b className="text-12.5 font-bold">{t.head.order}</b>
        <span className="text-11 text-muted">{t.head.meta}</span>
      </div>
      {students.map((student) => (
        <div key={student.id} className="flex items-center gap-3 px-5 py-3.5 border-b border-linesoft last:border-b-0">
          <div className="w-8.5 h-8.5 flex-none rounded-full bg-teal-wash text-teal-deep flex items-center justify-center text-11.5 font-bold">
            {initials(student.name)}
          </div>
          <div className="flex-1">
            <b className="block text-12.5 font-bold">{student.name}</b>
            <span className="block text-11 text-muted mt-0.75">{fill(t.lastActive, { date: dayMonth(student.lastActiveAt) })}</span>
          </div>
          <span className="w-27.5 flex-none text-11.5 text-muted">{student.trackName}</span>
          <div className="w-30 flex-none flex items-center gap-2">
            <div className="bar"><i style={{ width: `${Math.round((student.doneTasks / student.totalTasks) * 100)}%` }} /></div>
            <span className="text-11 text-muted"><bdi>{num(student.doneTasks)} / {num(student.totalTasks)}</bdi></span>
          </div>
          <span className="w-8 flex-none text-12.5 font-bold text-end"><bdi>{score(student.score)}</bdi></span>
          {student.lateDays > 0
            ? <StatusChip kind="due" label={fill(t.late, { days: daysPhrase(student.lateDays) })} />
            : <StatusChip kind="open" label={t.active} />}
          <span className="w-13 flex-none text-11.5 font-semibold text-teal-deep text-end">{t.open}</span>
        </div>
      ))}
    </div>
  )
}
