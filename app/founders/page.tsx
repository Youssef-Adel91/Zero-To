import type { Metadata } from 'next'
import Link from 'next/link'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { judgeGate } from '@/lib/zt/gate'

export const metadata: Metadata = { title: 'طلبات البوابة' }
export const dynamic = 'force-dynamic'

const DECIDED = { enter: ['يدخل', 'ok'], enrolled: ['في البرنامج', 'ok'], meeting: ['مكالمة', undefined], not_yet: ['لسه', 'warn'], submitted: ['مستني قرار', 'warn'], draft: ['لسه بيكتب', undefined] } as const
const SUGGEST = { enter: 'يدخل', meeting: 'مكالمة', not_yet: 'لسه' } as const

export default async function Founders({ searchParams }: { searchParams: { only?: string } }) {
  const [me, all] = await Promise.all([store.viewer(), store.listAllApplications()])
  const sent = all.filter((a) => a.status !== 'draft')
  const waiting = sent.filter((a) => a.status === 'submitted')
  const shown = searchParams.only === 'waiting' ? waiting : sent
  const count = (...s: string[]) => sent.filter((a) => s.includes(a.status)).length
  const stats: [string, number][] = [['بدأوا البوابة', all.length], ['خلّصوها', sent.length], ['يدخل', count('enter', 'enrolled')], ['مكالمة', count('meeting')], ['لسه', count('not_yet')]]
  return (
    <Shell role="admin" active="gate" name={me.name} sub="مؤسس">
      <Head title="طلبات البوابة" />
      <div className="cards">{stats.map(([label, n]) => <section key={label} className="card stat"><div className="n">{ar(n)}</div><p className="small muted">{label}</p></section>)}</div>
      <div className="row">
        <Link href="/founders" className={`btn sm ${searchParams.only ? 'quiet' : ''}`}>الكل {ar(sent.length)}</Link>
        <Link href="/founders?only=waiting" className={`btn sm ${searchParams.only ? '' : 'quiet'}`}>مستني قرار {ar(waiting.length)}</Link>
      </div>
      {shown.length === 0 ? <p className="card muted">مفيش طلبات هنا.</p> : (
        <div className="tablecard">
          <table>
            <thead><tr><th>المتقدم</th><th>الفكرة</th><th>المحادثات</th><th>اقتراح النظام</th><th>قرار المؤسس</th><th /></tr></thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.userId}>
                  <td className="strong">{a.name}</td>
                  <td>{a.data.answers.q6}</td>
                  <td>{ar(a.data.conversations.length)} من ٥</td>
                  <td>{SUGGEST[judgeGate(a.data).outcome]}</td>
                  <td><Chip tone={DECIDED[a.status][1]}>{DECIDED[a.status][0]}</Chip></td>
                  <td><Link href={`/founders/${a.userId}`} className={`btn sm ${a.status === 'submitted' ? '' : 'quiet'}`}>{a.status === 'submitted' ? 'راجع' : 'افتح'}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted">اقتراح النظام بيظهر للمؤسس بس. المتقدم بيشوف قرار المؤسس.</p>
    </Shell>
  )
}
