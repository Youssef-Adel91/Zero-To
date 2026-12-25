import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Checks, Chip, Head, Shell, ar } from '@/components/zt/ui'
import { Rows, Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { buildProfile } from '@/lib/zt/profile'
import { taskByKey } from '@/lib/zt/program'
import { options } from '@/lib/zt/state'
import { reviewTask } from '@/app/journey/actions'

export const metadata: Metadata = { title: 'مراجعة' }
export const dynamic = 'force-dynamic'

export default async function ReviewTask({ params, searchParams }: { params: { id: string; key: string }; searchParams: { error?: string } }) {
  const task = taskByKey(params.key)
  const [me, app, work] = await Promise.all([store.viewer(), store.getApplication(params.id), store.listWork(params.id)])
  const mine = work.find((w) => w.key === params.key)
  if (!task || !mine || !app) notFound()
  const counter = task.key === 'w1-counter'
  const final = task.key === 'w4-final'
  const rows = (mine.content.rows as string[][] | undefined) ?? []
  const o = final ? options(app, work) : null
  return (
    <Shell role="coach" active={final ? 'finals' : 'queue'} name={me.name} sub="مدرب">
      <Head crumb={['/coach', 'طابور المراجعة']} title={counter ? `عدّاد ${app.name}` : final ? `مذكرة ${app.name}: «${String(mine.content.decision ?? '')}»` : `${app.name}: ${task.title}`}
        lead={counter ? 'القرار للمدرب.' : final ? 'اللي بيصحح هنا مش هو اللي بيعرض العقد.' : task.brief} />
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      {counter ? (
        <div className="cards">
          {['عندهم المشكلة', 'حاولوا يحلوها', 'دفعوا في بديل'].map((label, i) => (
            <section key={label} className="card stat"><div className="n">{ar(rows.filter((r) => r[i + 1] === 'أيوه').length)}</div><p className="small muted">{label}، من {ar(rows.length)}</p></section>
          ))}
        </div>
      ) : null}
      <div className="two">
        <div className="stack">
          {task.fields.map((f) => f.kind === 'rows'
            ? <Rows key={f.key} name={f.key} columns={f.columns!} rows={(mine.content[f.key] as string[][] | undefined) ?? []} min={f.min ?? 1} readOnly />
            : <section key={f.key} className="card stack s"><h3>{f.label}</h3><p style={{ whiteSpace: 'pre-wrap' }}>{String(mine.content[f.key] ?? '') || '—'}</p></section>)}
          {mine.status === 'submitted' ? (
            <form action={reviewTask} className="card stack">
              <input type="hidden" name="userId" value={app.userId} /><input type="hidden" name="key" value={task.key} />
              <label className="f">{counter ? 'السبب (بيتبعت للمشارك)' : 'ملاحظتك'}<textarea name="note" rows={3} /></label>
              <div className="row">
                <Submit value="pass">{counter ? 'المشكلة عدّت' : final ? 'اعتمد القرار' : 'عدّى'}</Submit>
                <Submit value="return" className="btn quiet">{counter ? 'غيّر الشريحة أو المشكلة' : final ? 'رجّعها بملاحظة' : 'رجّعه بتعديل'}</Submit>
              </div>
            </form>
          ) : <p className="note ok">{mine.status === 'passed' ? 'اتعمد.' : 'رجع للمشارك.'}{mine.coachNote ? ` ملاحظتك: ${mine.coachNote}` : ''}</p>}
        </div>
        <div className="stack">
          {o ? (
            <section className="card stack s">
              <h3>شروط «ابني معانا»</h3>
              <Checks quiet items={[`${o.met ? 'عدّى' : 'ما عدّاش'} شرط الإيقاف (${ar(o.committed)} قصاد ${ar(o.need)})`, `التزامات مدفوعة: ${ar(o.paid)}`, `المسار: ${o.path || '—'}`]} />
              <p><Chip tone={o.withUs ? 'ok' : 'warn'}>{o.withUs ? 'الشروط متحققة' : 'الشروط مش متحققة'}</Chip></p>
            </section>
          ) : null}
          {counter ? <p className="card tint callout">بعد القرار: «عدّت» بتفتح المذكرة.</p> : null}
          <section className="card stack s">
            <h3>صورة المشارك</h3>
            <div className="lines">{buildProfile(app.data, work).skills.map((s) => <div key={s.key} className="kv"><span className="muted">{s.label}</span><b>{ar(s.value)}</b></div>)}</div>
          </section>
        </div>
      </div>
    </Shell>
  )
}
