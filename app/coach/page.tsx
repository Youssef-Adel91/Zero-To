import type { Metadata } from 'next'
import Link from 'next/link'
import { Page, Tag } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { taskByKey } from '@/lib/zt/program'

export const metadata: Metadata = { title: 'مراجعة التاسكات' }
export const dynamic = 'force-dynamic'

export default async function Coach() {
  const waiting = await store.listWaiting()
  return (
    <Page links={[['/coach', 'المراجعة'], ['/trainer', 'لوحة المدرب']]}>
      <div className="stack">
        <h1>مستنيين مراجعتك</h1>
        {waiting.length === 0 ? <p className="card muted">مفيش تسليمات مستنية.</p> : (
          <div className="list">{waiting.map((w) => <Link key={w.userId + w.key} href={`/coach/${w.userId}/${w.key}`}><div><strong>{w.name}</strong><p className="muted small">{taskByKey(w.key)?.title}</p></div><Tag tone="warn">أسبوع {w.key[1]}</Tag></Link>)}</div>
        )}
      </div>
    </Page>
  )
}
