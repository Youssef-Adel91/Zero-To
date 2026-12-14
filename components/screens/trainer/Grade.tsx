import GradeSheet from './GradeSheet'
import GradePanel from './GradePanel'
import { fill, num } from '@/lib/format'
import { grade as t } from '@/lib/i18n'
import type { GradeView } from '@/lib/types'

export default function Grade({ view, error }: { view: GradeView; error?: string }) {
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { student: view.studentName, task: view.taskTitle, version: num(view.version) })}</p>
        </div>
      </div>
      <div className="grid grid-cols-fill-380 gap-4 items-start max-w-1120">
        <GradeSheet view={view} />
        <GradePanel view={view} error={error} />
      </div>
    </>
  )
}
