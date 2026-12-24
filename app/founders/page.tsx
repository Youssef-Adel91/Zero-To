import type { Metadata } from 'next'
import Link from 'next/link'
import { Page, Tag } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { judgeGate } from '@/lib/zt/gate'

export const metadata: Metadata = { title: 'طلبات البوابة' }
export const dynamic = 'force-dynamic'

export default async function Founders() {
  const apps = await store.listApplications()
  const NAMES = { submitted: 'مستني قرار', enter: 'يدخل', meeting: 'مقابلة', not_yet: 'لسه', enrolled: 'في البرنامج', draft: 'مسودة' } as const
  return (
    <Page links={[['/founders', 'الطلبات'], ['/coach', 'المراجعة'], ['/admin', 'الإدارة']]}>
      <div className="stack">
        <h1>طلبات البوابة</h1>
        {apps.length === 0 ? <p className="card muted">مفيش طلبات لسه.</p> : (
          <div className="list">
            {apps.map((a) => {
              const s = judgeGate(a.data)
              return (
                <Link key={a.userId} href={`/founders/${a.userId}`}>
                  <div><strong>{a.name}</strong><p className="muted small">{a.data.answers.q6}</p></div>
                  <div className="row"><Tag tone={s.outcome === 'enter' ? 'ok' : s.outcome === 'meeting' ? 'warn' : 'bad'}>{s.score} من ١٠٠</Tag><Tag>{NAMES[a.status]}</Tag></div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </Page>
  )
}
