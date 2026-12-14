import GradeSheet from './GradeSheet'
import GradePanel from './GradePanel'
import AiDraftCard from './AiDraftCard'
import { fill, num } from '@/lib/format'
import { grade as t } from '@/lib/i18n'
import { graderInstructions } from '@/lib/grading/core'
import type { GradeView } from '@/lib/types'

export default function Grade({ view, error, aiEnabled, aiNotice }: { view: GradeView; error?: string; aiEnabled: boolean; aiNotice?: string }) {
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
        <div className="flex flex-col gap-4">
          <AiDraftCard submissionId={view.submissionId} draft={view.aiDraft} enabled={aiEnabled} notice={aiNotice} graderLines={graderInstructions(view.body.join('\n'))} />
          <GradePanel view={view} error={error} />
        </div>
      </div>
    </>
  )
}
