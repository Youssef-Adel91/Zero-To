import CohortTable from './CohortTable'
import { countPhrase, fill, num } from '@/lib/format'
import { cohort as t, common } from '@/lib/i18n'
import type { CohortView } from '@/lib/types'

export default function Cohort({ view }: { view: CohortView }) {
  const chips = [
    { key: 'all', label: t.filters.all, count: view.students.length, on: true },
    ...view.tracks.map((track) => ({ key: track.name, label: track.name, count: track.count, on: false })),
    { key: 'attention', label: t.filters.attention, count: view.needsAttention, on: false },
  ]
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { students: countPhrase(view.students.length, common.studentCount), tracks: countPhrase(view.tracks.length, common.trackCount), attention: num(view.needsAttention) })}</p>
        </div>
        <button className="btn btn-ghost ms-auto h-9 px-4 text-[12.5px]">{t.report}</button>
      </div>
      <div className="max-w-[1040px]">
        <div className="flex gap-2 mb-[14px]">
          {chips.map((chip) => (
            <div key={chip.key} className={'h-8 rounded-full px-[15px] text-[12px] border flex items-center gap-[7px] ' +
              (chip.on ? 'bg-ink text-paper border-ink' : 'bg-surface text-ink border-line')}>
              {chip.label}
              <b className={'text-[11.5px] font-bold ' + (chip.on ? 'opacity-70' : 'opacity-55')}>{num(chip.count)}</b>
            </div>
          ))}
        </div>
        <CohortTable students={view.students} />
      </div>
    </>
  )
}
