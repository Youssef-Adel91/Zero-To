import type { Metadata } from 'next'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { ago } from '@/lib/zt/ago'

export const metadata: Metadata = { title: 'الدفعة' }
export const dynamic = 'force-dynamic'

export default async function Cohort() {
  const [me, apps, work] = await Promise.all([store.viewer(), store.listAllApplications(), store.listAllWork()])
  const people = apps.filter((a) => a.status === 'enrolled')
  const of = (id: string) => work.filter((w) => w.userId === id)
  const memo = (id: string, key: string) => {
    const s = of(id).find((w) => w.key === key)?.status
    return s === 'passed' ? <Chip tone="ok">عدّت</Chip> : s === 'submitted' ? <Chip tone="warn">مستنية</Chip> : s === 'returned' ? <Chip>رجعت</Chip> : <Chip>لسه</Chip>
  }
  const stats: [string, number][] = [
    ['مشاركين', people.length],
    ['مذكرات اتقيّمت', work.filter((w) => w.status === 'passed' && (w.key.endsWith('-memo') || w.key === 'w4-final')).length],
    ['مستني مراجعة', work.filter((w) => w.status === 'submitted').length],
  ]
  return (
    <Shell role="admin" active="cohorts" name={me.name} sub="مؤسس">
      <Head title="الدفعة" />
      <div className="cards">{stats.map(([label, n]) => <section key={label} className="card stat"><div className="n">{ar(n)}</div><p className="small muted">{label}</p></section>)}</div>
      {people.length === 0 ? <p className="card muted">لسه مفيش مشاركين. افتح الأربع أسابيع من طلب اتقبل.</p> : (
        <div className="tablecard">
          <table>
            <thead><tr><th>المشارك</th><th>مذكرة ١</th><th>مذكرة ٢</th><th>مذكرة ٣</th><th>النهائية</th><th>آخر نشاط</th></tr></thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.userId}>
                  <td className="strong">{p.name}</td>
                  {['w1-memo', 'w2-memo', 'w3-memo', 'w4-final'].map((k) => <td key={k}>{memo(p.userId, k)}</td>)}
                  <td>{ago(of(p.userId).map((w) => w.updatedAt).sort().at(-1) ?? null)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  )
}
