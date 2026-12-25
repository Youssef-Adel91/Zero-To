import type { Metadata } from 'next'
import Link from 'next/link'
import { Head, Shell, ar } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { standing } from '@/lib/zt/state'
import { taskByKey } from '@/lib/zt/program'

export const metadata: Metadata = { title: 'المشاركين' }
export const dynamic = 'force-dynamic'

export default async function People() {
  const [me, apps, work] = await Promise.all([store.viewer(), store.listAllApplications(), store.listAllWork()])
  const people = apps.filter((a) => a.status === 'enrolled')
  return (
    <Shell role="coach" active="people" name={me.name} sub="مدرب">
      <Head title="المشاركين" />
      {people.length === 0 ? <p className="card muted">لسه مفيش مشاركين.</p> : people.map((p) => {
        const mine = work.filter((w) => w.userId === p.userId)
        const st = standing(mine)
        return (
          <section key={p.userId} className="card stack s">
            <div className="row between"><h3>{p.name}</h3><span className="small muted">الأسبوع {ar(st.current)}، خلّص {ar(st.done)} من ٤</span></div>
            <p className="callout muted">{p.data.answers.q6}</p>
            <div className="row">{mine.filter((w) => w.status !== 'draft').map((w) => <Link key={w.key} href={`/coach/${p.userId}/${w.key}`} className="btn quiet sm">{taskByKey(w.key)?.title ?? w.key}</Link>)}</div>
          </section>
        )
      })}
    </Shell>
  )
}
