import CohortRows from './CohortRows'
import CohortTools from './CohortTools'
import SessionLinks from './SessionLinks'
import { countPhrase, fill, num, plural } from '@/lib/format'
import { cohorts as t, common } from '@/lib/i18n'
import type { AdminCohortRow, AdminSessionRow } from '@/lib/types'

const TRACK_COUNT = 3

export default function Cohorts({ rows, sessions }: { rows: AdminCohortRow[]; sessions: AdminSessionRow[] }) {
  const students = rows.reduce((sum, row) => sum + row.seats, 0)
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{t.title}</h1>
          <p>{fill(t.sub, { cohorts: plural(rows.length, { one: t.cohortCount.one, two: t.cohortCount.two, few: fill(t.cohortCount.few, { n: num(rows.length) }), many: fill(t.cohortCount.many, { n: num(rows.length) }) }), students: plural(students, { one: t.studentCount.one, two: t.studentCount.two, few: fill(t.studentCount.few, { n: num(students) }), many: fill(t.studentCount.many, { n: num(students) }) }), tracks: countPhrase(TRACK_COUNT, common.trackCount) })}</p>
        </div>
        <a href="#new-cohort" className="btn ms-auto h-9 px-4 text-12.5">{t.create}</a>
      </div>
      <div className="max-w-1040">
        <CohortRows rows={rows} />
        <CohortTools rows={rows} />
        <SessionLinks rows={sessions} />
      </div>
    </>
  )
}
