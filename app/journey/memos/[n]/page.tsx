import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import { WEEKS, taskByKey } from '@/lib/zt/program'
import { finalKey } from '@/lib/zt/state'
import { load } from '../../load'

export const metadata: Metadata = { title: 'المذكرة' }
export const dynamic = 'force-dynamic'

export default async function Memo({ params }: { params: { n: string } }) {
  const week = WEEKS.find((w) => String(w.n) === params.n)
  if (!week) notFound()
  const { st, shell } = await load()
  const task = taskByKey(finalKey(week.n))!
  const memo = st.by.get(task.key)
  return (
    <Shell {...shell} active="memos">
      <Head crumb={['/journey/memos', 'المذكرات']} title={week.n === 4 ? 'المذكرة النهائية' : `مذكرة الأسبوع ${ar(week.n)}`}
        chip={memo?.status === 'passed' ? <Chip tone="ok">اتراجعت</Chip> : memo?.status === 'submitted' ? <Chip>عند المدرب</Chip> : <Chip>لسه</Chip>} />
      <div className="two">
        <article className="card stack">
          {memo ? task.fields.map((f) => (
            <section key={f.key} className="stack s"><h3>{f.label}</h3><p style={{ whiteSpace: 'pre-wrap' }}>{String(memo.content[f.key] ?? '') || '—'}</p></section>
          )) : <p className="muted">لسه ما كتبتش المذكرة دي.</p>}
          {!st.locked(task) && memo?.status !== 'passed' && memo?.status !== 'submitted' ? <Link href={`/journey/task/${task.key}`} className="btn">اكتب المذكرة</Link> : null}
        </article>
        <div className="stack">
          <section className="card stack s">
            <h3>رد المدرب</h3>
            <p className={memo?.coachNote ? '' : 'muted callout'}>{memo?.coachNote ? `«${memo.coachNote}»` : 'لسه مفيش رد.'}</p>
          </section>
          {memo?.status === 'passed' ? (
            week.n < 4 ? <Link href={`/journey/week/${week.n + 1}`} className="btn block">للأسبوع {ar(week.n + 1)}</Link> : <Link href="/journey/decision" className="btn block">شوف القرار</Link>
          ) : null}
        </div>
      </div>
    </Shell>
  )
}
