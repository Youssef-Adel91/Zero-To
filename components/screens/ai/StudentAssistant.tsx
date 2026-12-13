import Icon from '@/components/icons'
import { ai } from '@/lib/i18n'
import { num } from '@/lib/format'
import type { AiStudentView } from '@/lib/types'

/** Student task screen with the assistant panel beside it. */
export default function StudentAssistant({ view }: { view: AiStudentView }) {
  const { task, assistant } = view
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{task.title}</h1>
          <p>{task.meta}</p>
        </div>
        <button className="btn btn-ghost btn-sm ms-auto" type="button">{ai.student.deliver}</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_.65fr] items-start">
        <section className="card p-5 flex flex-col">
          <div className="flex items-center gap-2">
            <span className="tag tag-live">{task.tag}</span>
            <span className="due">{task.due}</span>
          </div>
          <h2 className="text-[15px] font-bold leading-[1.6] mt-3 max-w-[520px]">{task.brief}</h2>

          <div className="mt-4">
            <div className="text-[11px] font-bold text-faint mb-1">{ai.student.stepsTitle}</div>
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
            <span className="text-[11.5px] font-bold text-muted"><bdi>{num(task.progressPct)}%</bdi></span>
          </div>

          <div className="mt-5 pt-4 border-t border-linesoft text-[11.5px] text-muted flex items-center gap-2">
            <span className="w-[6px] h-[6px] rounded-full bg-teal" />
            {task.foot}
          </div>
        </section>

        <section className="card flex flex-col overflow-hidden">
          <div className="card-h">
            <span className="w-[24px] h-[24px] rounded-[7px] bg-lime text-lime-ink text-[10px] font-bold flex items-center justify-center [direction:ltr]">AI</span>
            <div>
              <h2>{ai.student.assistantTitle}</h2>
              <span className="block text-[10.5px] text-muted mt-[2px]">{ai.student.assistantSub}</span>
            </div>
          </div>

          <div className="p-4 flex flex-col gap-[10px]">
            {assistant.messages.map((message) => (
              <div
                key={message.id}
                className={
                  'rounded-[11px] px-[13px] py-[10px] text-[12px] leading-[1.9] ' +
                  (message.from === 'me' ? 'bg-teal-wash text-ink border border-line ms-6' : 'bg-chip me-3')
                }
              >
                <span className={'block text-[10px] font-bold mb-1 ' + (message.from === 'me' ? 'text-teal-deep' : 'text-faint')}>
                  {message.from === 'me' ? ai.student.meWho : ai.student.assistantWho}
                </span>
                {message.text}
              </div>
            ))}
          </div>

          <div className="px-4 flex flex-wrap gap-[6px]">
            {assistant.chips.map((chip) => (
              <span key={chip} className="text-[10.5px] text-muted border border-line rounded-full px-[9px] py-[4px] bg-surface">{chip}</span>
            ))}
          </div>

          <div className="p-4">
            <div className="border border-line rounded-[10px] bg-surface flex items-center gap-2 px-3 py-[9px]">
              <span className="text-[11.5px] text-faint">{ai.student.composer}</span>
              <span className="ms-auto text-teal-deep"><Icon name="arrow" size={14} className="rotate-180" /></span>
            </div>
            <div className="text-[10.5px] text-faint mt-[10px] leading-[1.7]">{ai.student.foot}</div>
          </div>
        </section>
      </div>
    </>
  )
}
