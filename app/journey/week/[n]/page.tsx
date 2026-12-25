import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/zt/icons'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import { WEEKS, graderLabel, weekTasks, type Task } from '@/lib/zt/program'
import { load } from '../../load'

export const metadata: Metadata = { title: 'مهام الأسبوع' }
export const dynamic = 'force-dynamic'

export default async function Week({ params }: { params: { n: string } }) {
  const week = WEEKS.find((w) => String(w.n) === params.n)
  if (!week) notFound()
  const { st, shell } = await load()
  const tasks = weekTasks(week.n)
  const next = st.next(week.n)
  const state = (t: Task) => {
    const s = st.by.get(t.key)?.status
    if (s === 'passed') return <Chip tone="ok">متقيّم</Chip>
    if (s === 'submitted') return <Chip>عند المدرب</Chip>
    if (s === 'returned') return <Chip tone="warn">رجعلك</Chip>
    if (st.locked(t)) return <Chip>مقفول</Chip>
    return t.key === next?.key ? <Chip tone="warn">دلوقتي</Chip> : <Chip>مستني</Chip>
  }
  return (
    <Shell {...shell} active="tasks">
      <Head eyebrow={`الأسبوع ${ar(week.n)} من ٤`} title={week.question} lead={`اقرا قبل الجلسة: ${week.reading}`} />
      <div className="row">{WEEKS.map((w) => <Link key={w.n} href={`/journey/week/${w.n}`} className={`btn sm ${w.n === week.n ? '' : 'quiet'}`}>{ar(w.n)}</Link>)}</div>
      <div className="two">
        <div className="stack">
          <div className="tablecard weektable">
            <table>
              <thead><tr><th>التاسك</th><th>المخرج</th><th>بيصححها</th><th>الحالة</th></tr></thead>
              <tbody>
                {tasks.map((t, i) => (
                  <tr key={t.key} className={t.key === next?.key ? 'current' : undefined}>
                    <td className="strong">{st.locked(t) ? `${ar(i + 1)}. ${t.title}` : <Link href={`/journey/task/${t.key}`}>{ar(i + 1)}. {t.title}</Link>}</td>
                    <td>{t.brief}</td>
                    <td>{graderLabel(t)}</td>
                    <td>{state(t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {next ? <Link href={`/journey/task/${next.key}`} className="btn">كمّل: {next.title} <Icon name="forward" size={18} /></Link> : null}
        </div>
        <div className="stack">
          <section className="card stack s"><h3>الجلسة: ١٥٠ دقيقة</h3><p className="callout muted">{week.session}</p></section>
          {week.n === 1 && !st.passed('w1-counter') ? <p className="card amber callout">المذكرة مقفولة: بتفتح بعد ما المدرب يقول «المشكلة عدّت» على العدّاد.</p> : null}
          {week.n > 1 && !st.passed(`w${week.n - 1}-memo`) ? <p className="card amber callout">الأسبوع ده بيفتح لما مذكرة الأسبوع {ar(week.n - 1)} تتقيّم.</p> : null}
          {week.n === 2 ? <p className="card amber callout">قاعدة: ممنوع ندرة مزيفة أو أرقام مش حقيقية. العرض اللي فيه كده بيترفض.</p> : null}
        </div>
      </div>
    </Shell>
  )
}
