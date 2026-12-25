import type { Metadata } from 'next'
import Link from 'next/link'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { taskByKey } from '@/lib/zt/program'
import { ago } from '@/lib/zt/ago'

export const metadata: Metadata = { title: 'طابور المراجعة' }
export const dynamic = 'force-dynamic'

export default async function Coach({ searchParams }: { searchParams: { only?: string } }) {
  const final = searchParams.only === 'final'
  const [me, all] = await Promise.all([store.viewer(), store.listWaiting()])
  const waiting = final ? all.filter((w) => w.key === 'w4-final') : all
  return (
    <Shell role="coach" active={final ? 'finals' : 'queue'} name={me.name} sub="مدرب">
      <Head title={final ? 'المذكرات النهائية' : 'طابور المراجعة'} chip={<Chip>{ar(waiting.length)} مستنيين</Chip>} lead="الأقدم فوق. انت اللي بتقرر." />
      {waiting.length === 0 ? <p className="card muted">مفيش تسليمات مستنية.</p> : (
        <div className="tablecard">
          <table>
            <thead><tr><th>المشارك</th><th>التسليم</th><th>الأسبوع</th><th>مستني من</th><th /></tr></thead>
            <tbody>
              {waiting.map((w) => (
                <tr key={w.userId + w.key}>
                  <td className="strong">{w.name}</td>
                  <td>{taskByKey(w.key)?.title ?? w.key}</td>
                  <td>{ar(taskByKey(w.key)?.week ?? 1)}</td>
                  <td>{ago(w.updatedAt)}</td>
                  <td><Link href={`/coach/${w.userId}/${w.key}`} className="btn sm">افتح</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  )
}
