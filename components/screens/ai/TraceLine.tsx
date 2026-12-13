import { ai } from '@/lib/i18n'
import { fill, num } from '@/lib/format'
import type { AiTrace } from '@/lib/types'

/** The conversation's record: steps, time and cost against its cap, open for detail. */
export default function TraceLine({ trace }: { trace: AiTrace }) {
  const t = ai.trace
  const summary = fill(t.summary, {
    steps: num(trace.steps.length),
    sec: num(trace.totalMs / 1000, 1),
    cost: num(trace.costUsd, 3),
    cap: num(trace.capUsd, 2),
  })
  return (
    <details className="text-[10.5px] text-faint leading-[1.7]">
      <summary className="cursor-pointer">{summary}</summary>
      <ol className="mt-2 flex flex-col gap-1">
        {trace.steps.map((step) => (
          <li key={step.id} className="flex items-center gap-2">
            <span className="font-bold">{t.kind[step.kind]}</span>
            <bdi className="[direction:ltr]">{step.name}</bdi>
            <span className="ms-auto"><bdi>{fill(t.ms, { ms: num(step.ms) })}</bdi></span>
          </li>
        ))}
      </ol>
    </details>
  )
}
