import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { judgeGate } from '@/lib/zt/gate'
import { slotLabel } from '@/lib/zt/slots'
import { decideApplication } from '@/app/journey/actions'
import type { ItemResult } from '@/lib/zt/types'

export const metadata: Metadata = { title: 'طلب' }
export const dynamic = 'force-dynamic'

const V = { pass: ['عدّى', 'ok'], borderline: ['على الحد', 'warn'], fail: ['ما عدّاش', 'bad'] } as const
const O = { enter: 'يدخل على طول', meeting: 'ميتينج نص ساعة', not_yet: 'لسه' } as const

const Items = ({ title, items }: { title: string; items: ItemResult[] }) => (
  <section className="card stack s">
    <h3>{title}</h3>
    <div className="lines">
      {items.map((i) => (
        <div key={i.n} className="row between" style={{ flexWrap: 'nowrap' }}>
          <div><strong>{ar(i.n)}. {i.label}</strong><p className="small muted">{i.reason}</p></div>
          <Chip tone={V[i.verdict][1]}>{V[i.verdict][0]}</Chip>
        </div>
      ))}
    </div>
  </section>
)

export default async function Review({ params, searchParams }: { params: { id: string }; searchParams: { error?: string } }) {
  const [me, app] = await Promise.all([store.viewer(), store.getApplication(params.id)])
  if (!app || app.status === 'draft') notFound()
  const [booking, seat] = await Promise.all([store.getExtra(app.userId, 'booking'), store.getExtra(app.userId, 'seat')])
  const s = judgeGate(app.data)
  const fixes = s.items.filter((i) => i.verdict !== 'pass').map((i) => `بند ${i.n}: ${i.reason} ${i.fix}`).join('\n')
  const a = app.data.answers
  return (
    <Shell role="admin" active="gate" name={me.name} sub="مؤسس">
      <Head crumb={['/founders', 'طلبات البوابة']} title={`${app.name}: ${a.q6}`} lead="النظام بيعلّم، والمؤسس بيأكّد." />
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      {booking ? <p className="note ok">اختار ميعاد المكالمة: {slotLabel(booking.slot)}</p> : null}
      {seat && app.status === 'enter' ? <p className="note ok">طلب يحجز مكانه. أكّد بـ«افتح الأربع أسابيع».</p> : null}
      <div className="two">
        <div className="stack">
          <Items title="١ لـ٥: محادثات «آخر مرة»" items={s.items.slice(0, 5)} />
          <Items title="٦ لـ١٠: إجابات الفورم" items={s.items.slice(5)} />
          <details className="card">
            <summary>الإجابات بالنص</summary>
            <div className="stack s small">
              <p>ورقة الفكرة: {app.data.idea.who} / {app.data.idea.today} / {app.data.idea.gap}</p>
              {app.data.conversations.map((c, i) => <p key={i}>{ar(i + 1)}. {c.person} ({c.source}، {c.when}): {c.action} «{c.quote}»</p>)}
              <p>س٦: {a.q6}</p><p>س٧: {a.q7a} {a.q7aLink} / {a.q7b} {a.q7bLink} / {a.q7from}</p><p>س٨: {a.q8x} من {a.q8of}: {a.q8did}</p><p>س٩: {a.q9person} (صف {a.q9row})</p><p>س١٠: {a.q10choice}، {a.q10why}</p>
            </div>
          </details>
          <form action={decideApplication} className="card stack">
            <input type="hidden" name="userId" value={app.userId} />
            <label className="f">رسالة للمتقدم<textarea name="note" rows={4} defaultValue={app.decisionNote || fixes} /></label>
            <label className="f">مواعيد المكالمة<textarea name="meeting" rows={3} dir="ltr" defaultValue={app.meetingTimes} placeholder={'2026-12-28 19:00\n2026-12-29 20:00'} /><span className="help">ميعاد في كل سطر بالشكل ده، بتوقيت القاهرة.</span></label>
            <div className="row">
              <Submit value="meeting">ميتينج</Submit>
              <Submit value="enter" className="btn quiet">دخّله على طول</Submit>
              <Submit value="not_yet" className="btn quiet">لسه</Submit>
              <Submit value="enrolled" className="btn signal">افتح الأربع أسابيع</Submit>
            </div>
          </form>
        </div>
        <div className="stack">
          <section className="card tint stack s"><p className="small teal">اقتراح النظام</p><h2>{O[s.outcome]}</h2><p className="small muted">{ar(s.score)} من ١٠٠</p></section>
          <section className="card stack s">
            <h3>قاعدة القرار</h3>
            <p className="callout">العشرة «عدّى»: يدخل.</p>
            <p className="callout">بند أو اتنين «على الحد»: ميتينج نص ساعة.</p>
            <p className="callout">أي «ما عدّاش» أو ٣ «على الحد»: لسه، برسالة.</p>
            <p className="small muted">مراجعة عشوائية: واحد من كل ١٠ دخلوا من غير ميتينج بيتعمله ميتينج.</p>
          </section>
        </div>
      </div>
    </Shell>
  )
}
