import Icon from '@/components/icons'
import Link from 'next/link'
import AssistantPanel from './AssistantPanel'
import { ai } from '@/lib/i18n'
import { num } from '@/lib/format'
import type { AiStudentView } from '@/lib/types'

/** Student task screen with the assistant panel beside it. */
export default function StudentAssistant({ view, feedbackEnabled = false }: { view: AiStudentView; feedbackEnabled?: boolean }) {
  const { task, assistant } = view
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{task.title}</h1>
          <p>{task.meta}</p>
        </div>
        <Link href="/student/tasks" className="btn btn-ghost btn-sm ms-auto">{ai.student.deliver}</Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-135-65 items-start">
        <section className="card p-5 flex flex-col">
          <div className="flex items-center gap-2">
            <span className="tag tag-live">{task.tag}</span>
            <span className="due">{task.due}</span>
          </div>
          <h2 className="text-15 font-bold leading-1.6 mt-3 max-w-520">{task.brief}</h2>

          <div className="mt-4">
            <div className="text-11 font-bold text-faint mb-1">{ai.student.stepsTitle}</div>
            {task.steps.map((step) => (
              <div key={step.id} className={'step ' + (step.state === 'done' ? 'step-done' : '')}>
                <span className={'ck ' + (step.state === 'done' ? 'ck-done' : '')}>
                  {step.state === 'done' ? <Icon name="check" size={10} /> : null}
                </span>
                <span>{step.text}</span>
                <span className="n">{step.note}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 mt-4">
            <div className="bar"><i style={{ width: `${task.progressPct}%` }} /></div>
            <span className="text-11.5 font-bold text-muted"><bdi>{num(task.progressPct)}%</bdi></span>
          </div>

          <div className="mt-5 pt-4 border-t border-linesoft text-11.5 text-muted flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-teal" />
            {task.foot}
          </div>
        </section>

        <section className="card flex flex-col overflow-hidden">
          <div className="card-h">
            <span className="w-6 h-6 rounded-7 bg-lime text-lime-ink text-10 font-bold flex items-center justify-center [direction:ltr]">AI</span>
            <div>
              <h2>{ai.student.assistantTitle}</h2>
              <span className="block text-10.5 text-muted mt-0.5">{ai.student.assistantSub}</span>
            </div>
          </div>

          <AssistantPanel assistant={assistant} feedbackEnabled={feedbackEnabled} />
        </section>
      </div>
    </>
  )
}
