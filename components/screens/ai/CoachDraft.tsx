import Icon from '@/components/icons'
import TraceLine from './TraceLine'
import { ai } from '@/lib/i18n'
import type { AiCoachView } from '@/lib/types'

/** Grading screen with the assistant's draft feedback beside the submission. */
export default function CoachDraft({ view }: { view: AiCoachView }) {
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{view.taskTitle}</h1>
          <p>{view.meta}</p>
        </div>
        <button className="btn btn-ghost btn-sm ms-auto" type="button">{ai.coach.previous}</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_.7fr] items-start">
        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-bold text-faint">{ai.coach.quoteLabel}</span>
            <span className="text-[11px] text-faint">{ai.coach.quoteMeta}</span>
          </div>
          <div className="quote mt-2">
            {view.quote.text}
            <span className="block text-[10.5px] text-faint mt-2">{view.quote.source}</span>
          </div>

          <div className="text-[11px] font-bold text-faint mt-5">{ai.coach.criteriaTitle}</div>
          <div className="mt-1">
            {view.criteria.map((criterion) => (
              <div key={criterion.id} className="flex items-center gap-[10px] py-[9px] border-b border-dashed border-linesoft last:border-b-0 text-[13px]">
                <span className={'ck ' + (criterion.state === 'clear' ? 'ck-done' : '')}>
                  {criterion.state === 'clear' ? <Icon name="check" size={10} /> : null}
                </span>
                <span>{criterion.text}</span>
                <span className={'n ms-auto text-[11.5px] ' + (criterion.state === 'missing' ? 'text-amber font-semibold' : 'text-faint')}>
                  {criterion.note}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-linesoft text-[11.5px] text-muted">{ai.coach.note}</div>
        </section>

        <section className="card flex flex-col overflow-hidden">
          <div className="card-h">
            <span className="w-[24px] h-[24px] rounded-[7px] bg-lime text-lime-ink text-[10px] font-bold flex items-center justify-center [direction:ltr]">AI</span>
            <div>
              <h2>{ai.coach.draftTitle}</h2>
              <span className="block text-[10.5px] text-muted mt-[2px]">{ai.coach.draftSub}</span>
            </div>
          </div>

          <div className="p-4">
            <div className="border border-line rounded-[11px] bg-chip p-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-bold bg-lime text-lime-ink rounded-[5px] px-[6px] py-[2px]">{ai.coach.draftLabel}</span>
                <span className="text-[10.5px] text-muted">{ai.coach.draftState}</span>
                <span className="ms-auto text-[10.5px] font-bold text-muted"><bdi>{view.draft.score}</bdi></span>
              </div>
              <p className="text-[12px] leading-[1.95]">{view.draft.text}</p>
            </div>

            <div className="mt-3 rounded-[11px] px-[13px] py-[10px] text-[12px] leading-[1.9] bg-surface border border-line">
              <span className="block text-[10px] font-bold text-faint mb-1">{ai.coach.assistantWho}</span>
              {view.note.text}
            </div>
          </div>

          <div className="px-4 pb-4 flex flex-col gap-2">
            <button className="btn btn-ghost h-[38px] text-[12.5px]" type="button">{ai.coach.edit}</button>
            <button className="btn h-[38px] text-[12.5px]" type="button">{ai.coach.send}</button>
            <div className="text-[10.5px] text-faint leading-[1.7] mt-1">{ai.coach.foot}</div>
            <TraceLine trace={view.trace} />
          </div>
        </section>
      </div>
    </>
  )
}
