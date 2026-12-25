import type { Metadata } from 'next'
import { Head, Shell, ar } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { WEEKS } from '@/lib/zt/program'

export const metadata: Metadata = { title: 'الجلسات' }
export const dynamic = 'force-dynamic'

export default async function CoachSessions() {
  const me = await store.viewer()
  return (
    <Shell role="coach" active="sessions" name={me.name} sub="مدرب">
      <Head title="الجلسات" lead="١٥٠ دقيقة لكل أسبوع." />
      {WEEKS.map((w) => (
        <section key={w.n} className="card stack s">
          <h3>الأسبوع {ar(w.n)}: {w.question}</h3>
          <p className="callout">{w.session}</p>
          <p className="small muted">قبلها: {w.reading}</p>
        </section>
      ))}
    </Shell>
  )
}
