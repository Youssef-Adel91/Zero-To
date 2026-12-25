import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Chip, Head, Ring, Shell, ar } from '@/components/zt/ui'
import { DECISIONS } from '@/lib/zt/program'
import { options } from '@/lib/zt/state'
import { load } from '../load'
import PrintButton from './PrintButton'

export const metadata: Metadata = { title: 'القرار' }
export const dynamic = 'force-dynamic'

export default async function Decision() {
  const { app, work, v, shell } = await load()
  if (!v) redirect('/journey/week/4')
  const o = options(app, work)
  const c = v.work.content as Record<string, string>
  const sheet = (work.find((w) => w.key === 'w4-sheet')?.content.rows as string[][] | undefined) ?? []
  const evidence = (
    <section className="card stack s">
      <h3>الدليل</h3>
      <div className="lines">
        <div className="kv"><span className="muted">التزامات قوية</span><b>{ar(o.committed)} من {ar(o.of)}</b></div>
        <div className="kv"><span className="muted">عرابين اتدفعت</span><b>{ar(o.paid)}</b></div>
        <div className="kv"><span className="muted">الدافع</span><b>{app.data.answers.q9person || '—'}</b></div>
      </div>
      <p style={{ whiteSpace: 'pre-wrap' }}>{c.proof}</p>
      <p className="small muted">{c.vsKill}</p>
    </section>
  )
  const flip = <section className="card amber stack s"><h3>القرار يتغيّر لو</h3><p>{c.flip}</p></section>
  const signed = v.work.coachNote ? <section className="card stack s"><h3>ملاحظة المدرب</h3><p>«{v.work.coachNote}»</p></section> : null

  if (v.withUs) {
    return (
      <Shell {...shell} active="memos">
        <Head eyebrow="المذكرة النهائية" title="قرارك" />
        <section className="card night stack l">
          <div className="row" style={{ gap: 28 }}>
            <Ring size={130} done={4} onDark><div className="small muted">القرار</div></Ring>
            <div className="grow stack s"><h1>{v.decision}</h1><p className="muted">{c.proof}</p></div>
          </div>
          <div className="row">{Object.values(DECISIONS).map((d) => <Chip key={d} tone={d === v.decision ? 'ok' : undefined}>{d}</Chip>)}</div>
        </section>
        <div className="two">
          <div className="stack">{evidence}{signed}</div>
          <div className="stack">
            {flip}
            <Link href="/journey/build" className="btn block">كمّل للمسار المتقدم</Link>
            <PrintButton />
          </div>
        </div>
      </Shell>
    )
  }
  return (
    <Shell {...shell} active="memos">
      <Head eyebrow="المذكرة النهائية" title={v.stop ? 'وقّف الفكرة دي' : 'ابني لوحدك'}
        lead={v.stop ? 'ده قرار على الفكرة، مش عليك. وعرفته قبل ما تصرف على البناء.' : 'فكرتك عدّت شرط الإيقاف. معاك ورقة البناء تبدأ بيها.'} />
      <div className="two">
        <div className="stack">
          {evidence}
          {!v.stop && sheet.length ? (
            <section className="card stack s"><h3>ورقة البناء</h3><ol>{sheet.map((r, i) => <li key={i}>{r[0]} <span className="small muted">(أثر {r[1] || '—'}، مجهود {r[2] || '—'})</span></li>)}</ol></section>
          ) : null}
          {flip}
          {signed}
        </div>
        <div className="stack">
          <p className="card tint">{v.stop ? 'فكرة جديدة؟ ترجع تبدأ من الموديول ١، من غير موديول صفر.' : 'الخطوة الجاية: ٣ شهور كوميونيتي مجاناً.'}</p>
          {v.stop ? <p className="small muted">الشفافية: عدد اللي طلعلهم «وقّف» في كل دفعة بيتعلن.</p> : null}
          <Link href="/journey/community" className="btn block">ادخل الكوميونيتي</Link>
          <PrintButton />
        </div>
      </div>
    </Shell>
  )
}
