import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Chip, Checks, Head, Shell, ar } from '@/components/zt/ui'
import { Rows, Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { DECISIONS, LADDER, PATHS, graderLabel, taskByKey, type Field } from '@/lib/zt/program'
import { buildProfile, forYou } from '@/lib/zt/profile'
import { options } from '@/lib/zt/state'
import { saveTask } from '../../actions'
import Assistant from '../../Assistant'
import { load } from '../../load'

export const metadata: Metadata = { title: 'المهمة' }
export const dynamic = 'force-dynamic'
// The coach call runs inside a server action on this page.
export const maxDuration = 60

const YES = ['أيوه', 'لأ']
const CHOICES: Record<string, Record<number, string[]>> = {
  'w1-counter': { 1: YES, 2: YES, 3: YES },
  'w3-outreach': { 2: ['اتبعت', 'رد', 'اتعرض عليه', ...LADDER.slice(0, 2)], 3: ['مستني', 'رد', 'رفض: سعر', 'رفض: تاني', 'التزم'] },
  'w3-commitment': { 1: LADDER },
  'w4-sheet': { 1: ['عالي', 'متوسط', 'قليل'], 2: ['عالي', 'متوسط', 'قليل'] },
}
const ADD: Record<string, string> = { 'w1-people': 'أضيف شخص', 'w1-conversations': 'سجّل محادثة', 'w3-outreach': 'سجّل رسالة' }

export default async function TaskPage({ params, searchParams }: { params: { key: string }; searchParams: { saved?: string; error?: string } }) {
  const task = taskByKey(params.key)
  if (!task) notFound()
  const { me, app, work, st, shell } = await load()
  if (st.locked(task)) redirect(`/journey/week/${task.week}`)
  const thread = await store.listMessages(me.id, task.key)
  const mine = st.by.get(task.key)
  const content = mine?.content ?? {}
  const readOnly = mine?.status === 'submitted' || mine?.status === 'passed'
  const o = task.key === 'w4-final' ? options(app, work) : null
  const path = String(st.by.get('w2-path')?.content.path ?? '')
  const pathLocked = ['submitted', 'passed'].includes(st.by.get('w2-path')?.status ?? '')

  const field = (f: Field) => {
    if (f.kind === 'rows') {
      return <Rows key={f.key} name={f.key} columns={f.columns!} rows={(content[f.key] as string[][] | undefined) ?? []} min={f.min ?? 1} readOnly={readOnly} choices={CHOICES[task.key]} addLabel={ADD[task.key]} />
    }
    const value = String(content[f.key] ?? '')
    const common = { name: `f.${f.key}`, defaultValue: value, readOnly }
    const allowed = f.key === 'decision' && o ? o.allowed : f.options
    return (
      <label key={f.key} className="f">
        {f.label}
        {f.kind === 'select' ? (
          <select name={common.name} defaultValue={value} disabled={readOnly}><option value="">اختار</option>{allowed!.map((x) => <option key={x}>{x}</option>)}</select>
        ) : f.kind === 'long' ? <textarea {...common} rows={3} /> : <input {...common} />}
        {f.hint ? <span className="help">{f.hint}</span> : null}
      </label>
    )
  }

  return (
    <Shell {...shell} active="tasks">
      <Head crumb={[`/journey/week/${task.week}`, 'مهام الأسبوع']} title={task.title} lead={task.brief}
        chip={mine?.status === 'passed' ? <Chip tone="ok">متقيّم</Chip> : mine?.status === 'submitted' ? <Chip>عند المدرب</Chip> : mine?.status === 'returned' ? <Chip tone="warn">رجعلك</Chip> : <Chip>بيصححها: {graderLabel(task)}</Chip>} />
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      {searchParams.saved ? <p className="note ok" role="status">{searchParams.saved === 'sent' ? 'اتسلّم.' : 'المسودة اتحفظت.'}</p> : null}
      {mine?.coachNote ? <p className={`note ${mine.status === 'passed' ? 'ok' : ''}`}>المدرب: {mine.coachNote}</p> : null}
      <div className="two">
        <form action={saveTask} className="stack" id="task-form" key={mine?.updatedAt ?? 'new'}>
          <input type="hidden" name="key" value={task.key} />
          {task.key === 'w3-outreach' ? <p><strong>اتبعت {ar(((content.rows as string[][] | undefined) ?? []).length)} من ٥٠.</strong> <span className="small muted">اكتب لكل واحد أعلى حاجة عملها.</span></p> : null}
          {task.fields.map(field)}
          {task.key === 'w2-offer' ? <p className="card amber callout">السعر ده فرض، مش قرار. بيتاختبر في الأسبوع ٣ بالالتزامات، وبيتراجع في الأسبوع ٤ على تكلفة التسليم.</p> : null}
          {readOnly ? <p className="muted">{mine?.status === 'passed' ? 'المهمة دي اتقيّمت.' : 'مستني المدرب.'}</p> : (
            <div className="row">
              <Submit value="send">{task.key === 'w4-final' ? 'سلّم المذكرة' : task.key === 'w4-sheet' ? 'ابعت ورقة البناء' : task.key === 'w2-offer' ? 'ابعت للمدرب' : 'سلّم المهمة'}</Submit>
              <Submit value="draft" className="btn quiet">احفظ مسودة</Submit>
            </div>
          )}
        </form>
        <div className="stack">
          {task.key === 'w2-offer' ? (
            <section className="card stack s">
              <h3>مسار التسليم</h3>
              {PATHS.map((p) => <label key={p} className="radio"><input type="radio" form="task-form" name="path" value={p} defaultChecked={p === path} disabled={readOnly || pathLocked} />{p}</label>)}
              <p className="small muted">بتختاره مع المدرب، والعرض بيوعد بحاجة المسار يقدر يسلّمها.</p>
            </section>
          ) : null}
          {task.key === 'w3-commitment' || task.key === 'w3-outreach' ? (
            <section className="card stack s">
              <h3>سلّم الالتزام</h3>
              <Checks quiet items={LADDER.slice(0, 2).map((l, i) => `${ar(i + 1)}. ${l}`)} />
              <p className="small muted">الإيميل أو «ابعتلي لما يخلص» ما يتحسبش التزام.</p>
              <p className="card tint small">مش شرط نجاح: اللي ما وصلش لالتزام مدفوع بيبني قراره على أعلى درجة وصلها.</p>
            </section>
          ) : null}
          {o ? (
            <>
              <section className="card stack s">
                <h3>المتاح ليك</h3>
                <p className="small muted">التزامات قوية: {ar(o.committed)}، وشرطك: {ar(o.need)} من {ar(o.of)}. عرابين مدفوعة: {ar(o.paid)}.</p>
                <Checks quiet items={o.allowed} />
                {o.allowed.includes(DECISIONS.build_with_us) ? null : <p className="small muted">«ابني معانا» محتاج تعدّي الشرط، والتزام مدفوع، ومسار غير (هـ).</p>}
              </section>
              {o.met ? null : <p className="card amber callout">الشرط ما عدّاش: «وقّف» هو القرار المتاح.</p>}
            </>
          ) : null}
          {task.key === 'w4-sheet' ? <p className="card callout muted">رتّب الخطوات بالأثر والمجهود. أول بند بس هو اللي ممكن يدخل في عقد.</p> : null}
          <section className="card stack s"><h3>ليك انت</h3>{forYou(buildProfile(app.data, work), task.skill).map((line) => <p key={line} className="small muted">{line}</p>)}</section>
          <Assistant task={task} thread={thread} />
        </div>
      </div>
    </Shell>
  )
}
