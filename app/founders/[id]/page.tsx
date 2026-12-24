import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Page, Tag } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { judgeGate } from '@/lib/zt/gate'
import { decideApplication } from '@/app/journey/actions'

export const metadata: Metadata = { title: 'طلب' }
export const dynamic = 'force-dynamic'

const V = { pass: ['عدّى', 'ok'], borderline: ['على الحد', 'warn'], fail: ['ما عدّاش', 'bad'] } as const
const O = { enter: 'يدخل من غير مقابلة', meeting: 'مقابلة ٣٠ دقيقة', not_yet: 'لسه' } as const

export default async function Review({ params, searchParams }: { params: { id: string }; searchParams: { error?: string } }) {
  const app = await store.getApplication(params.id)
  if (!app || app.status === 'draft') notFound()
  const s = judgeGate(app.data)
  const fixes = s.items.filter((i) => i.verdict !== 'pass').map((i) => `بند ${i.n}: ${i.reason} ${i.fix}`).join('\n')
  const a = app.data.answers
  return (
    <Page narrow links={[['/founders', 'الطلبات']]}>
      <div className="stack">
        <h1>{app.name}</h1>
        {searchParams.error ? <p className="note bad">{searchParams.error}</p> : null}
        <p>اقتراح النظام: <strong>{O[s.outcome]}</strong> ({s.score} من ١٠٠)</p>
        <div className="list">{s.items.map((i) => <div key={i.n}><div><strong>{i.n}. {i.label}</strong><p className="muted small">{i.reason}</p></div><Tag tone={V[i.verdict][1]}>{V[i.verdict][0]}</Tag></div>)}</div>
        <details className="card"><summary>الإجابات بالنص</summary>
          <div className="stack gap-s small">
            <p>ورقة الفكرة: {app.data.idea.who} · {app.data.idea.today} · {app.data.idea.gap}</p>
            {app.data.conversations.map((c, i) => <p key={i}>{i + 1}. {c.person} ({c.source}، {c.when}): {c.action} «{c.quote}»</p>)}
            <p>س٦: {a.q6}</p><p>س٧: {a.q7a} {a.q7aLink} / {a.q7b} {a.q7bLink} / {a.q7from}</p><p>س٨: أقل من {a.q8x} من {a.q8of}: {a.q8did}</p><p>س٩: {a.q9person} (صف {a.q9row})</p><p>س١٠: {a.q10choice} · {a.q10why}</p>
          </div>
        </details>
        <form action={decideApplication} className="card stack">
          <input type="hidden" name="userId" value={app.userId} />
          <label>رسالة للمشارك<textarea name="note" defaultValue={app.decisionNote || fixes} /></label>
          <label>مواعيد المقابلة<input name="meeting" defaultValue={app.meetingTimes} placeholder="لو هتقابله" /></label>
          <div className="row">
            <Submit value="enter">يدخل</Submit><Submit value="meeting" className="btn quiet">مقابلة</Submit><Submit value="not_yet" className="btn quiet">لسه</Submit><Submit value="enrolled" className="btn signal">افتح الأربع أسابيع</Submit>
          </div>
        </form>
      </div>
    </Page>
  )
}
