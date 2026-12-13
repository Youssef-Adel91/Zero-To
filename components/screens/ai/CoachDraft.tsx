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

      <div className="grid gap-4 lg:grid-cols-130-70 items-start">
        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-11 font-bold text-faint">{ai.coach.quoteLabel}</span>
            <span className="text-11 text-faint">{ai.coach.quoteMeta}</span>
          </div>
          <div className="quote mt-2">
            {view.quote.text}
            <span className="block text-10.5 text-faint mt-2">{view.quote.source}</span>
          </div>

          <div className="text-11 font-bold text-faint mt-5">{ai.coach.criteriaTitle}</div>
          <div className="mt-1">
            {view.criteria.map((criterion) => (
              <div key={criterion.id} className="flex items-center gap-2.5 py-2.25 border-b border-dashed border-linesoft last:border-b-0 text-13">
                <span className={'ck ' + (criterion.state === 'clear' ? 'ck-done' : '')}>
                  {criterion.state === 'clear' ? <Icon name="check" size={10} /> : null}
                </span>
                <span>{criterion.text}</span>
                <span className={'n ms-auto text-11.5 ' + (criterion.state === 'missing' ? 'text-amber font-semibold' : 'text-faint')}>
                  {criterion.note}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-linesoft text-11.5 text-muted">{ai.coach.note}</div>
        </section>

        <section className="card flex flex-col overflow-hidden">
          <div className="card-h">
            <span className="w-6 h-6 rounded-7 bg-lime text-lime-ink text-10 font-bold flex items-center justify-center [direction:ltr]">AI</span>
            <div>
              <h2>{ai.coach.draftTitle}</h2>
              <span className="block text-10.5 text-muted mt-0.5">{ai.coach.draftSub}</span>
            </div>
          </div>

          <div className="p-4">
            <div className="border border-line rounded-11 bg-chip p-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-10 font-bold bg-lime text-lime-ink rounded-5 px-1.5 py-0.5">{ai.coach.draftLabel}</span>
                <span className="text-10.5 text-muted">{ai.coach.draftState}</span>
                <span className="ms-auto text-10.5 font-bold text-muted"><bdi>{view.draft.score}</bdi></span>
              </div>
              <p className="text-12 leading-1.95">{view.draft.text}</p>
            </div>

            <div className="mt-3 rounded-11 px-3.25 py-2.5 text-12 leading-1.9 bg-surface border border-line">
              <span className="block text-10 font-bold text-faint mb-1">{ai.coach.assistantWho}</span>
              {view.note.text}
            </div>
          </div>

          <div className="px-4 pb-4 flex flex-col gap-2">
            <button className="btn btn-ghost h-9.5 text-12.5" type="button">{ai.coach.edit}</button>
            <button className="btn h-9.5 text-12.5" type="button">{ai.coach.send}</button>
            <div className="text-10.5 text-faint leading-1.7 mt-1">{ai.coach.foot}</div>
            <TraceLine trace={view.trace} />
          </div>
        </section>
      </div>
    </>
  )
}
