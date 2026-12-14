import Icon from '@/components/icons'
import { stepProgressAction } from '@/app/actions'
import { dashboard as d } from '@/lib/i18n'
import type { HomeView } from '@/lib/types'

type Step = NonNullable<HomeView['currentTask']>['steps'][number]

/**
 * One step of the current task. A plain step ticks on and off with its circle;
 * a counted step (3 of 5 interviews) has a minus and a plus beside its count.
 * Each button is its own small form, so it works before any script loads.
 */
export default function StepRow({ step, note }: { step: Step; note: string }) {
  const counted = Boolean(step.progress)
  const canAdd = counted && !step.done
  const canRemove = counted && (step.progress?.done ?? 0) > 0

  return (
    <div className={`step${step.done ? ' step-done' : ''}`}>
      {counted ? (
        <span className={`ck${step.done ? ' ck-done' : ''}`}>{step.done ? <Icon name="check" size={11} /> : null}</span>
      ) : (
        <form action={stepProgressAction.bind(null, step.id, step.done ? -1 : 1)} className="contents">
          <button type="submit" aria-label={step.done ? d.task.steps.unmark : d.task.steps.mark}
            className={`ck${step.done ? ' ck-done' : ''} cursor-pointer`}>
            {step.done ? <Icon name="check" size={11} /> : null}
          </button>
        </form>
      )}
      <span>{step.text}</span>
      <span className="n"><bdi>{note}</bdi></span>
      {counted ? (
        <span className="flex gap-1">
          <form action={stepProgressAction.bind(null, step.id, -1)}>
            <button type="submit" disabled={!canRemove} aria-label={d.task.steps.remove}
              className={'btn btn-ghost btn-sm w-7 px-0' + (canRemove ? '' : ' opacity-45')}>−</button>
          </form>
          <form action={stepProgressAction.bind(null, step.id, 1)}>
            <button type="submit" disabled={!canAdd} aria-label={d.task.steps.add}
              className={'btn btn-ghost btn-sm w-7 px-0' + (canAdd ? '' : ' opacity-45')}>+</button>
          </form>
        </span>
      ) : null}
    </div>
  )
}
