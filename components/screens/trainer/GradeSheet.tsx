import { dayMonthClock, fill, num } from '@/lib/format'
import StatusChip from '@/components/ui/StatusChip'
import { grade as t } from '@/lib/i18n'
import type { GradeView } from '@/lib/types'

export default function GradeSheet({ view }: { view: GradeView }) {
  return (
    <div className="card">
      <div className="px-5 pt-4.5 pb-4">
        <div className="flex items-center gap-2 mb-3">
          <StatusChip kind="graded" label={fill(t.submitted, { at: dayMonthClock(view.submittedAt) })} />
          <span className="text-11.5 text-muted">{view.versionNote}</span>
        </div>
        <div className="bg-chip rounded-12 p-4 text-12.5 leading-1.95 text-ink flex flex-col gap-2">
          {view.body.map((paragraph, index) => (
            <p key={index} className={index === 0 ? 'font-bold' : ''}>{paragraph}</p>
          ))}
        </div>
        {view.file ? (
          <div className="mt-4 flex items-center gap-2 text-12 text-muted">
            <span className="w-4 h-4 rounded-3 bg-teal-wash" />
            {fill(t.file, { name: view.file.name, size: num(view.file.sizeKb) })}
          </div>
        ) : null}
      </div>
    </div>
  )
}
