import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Page, Tag } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import TaskFields from '@/components/zt/TaskFields'
import * as store from '@/lib/zt/store'
import { coachConfigured } from '@/lib/zt/coach'
import { taskByKey } from '@/lib/zt/program'
import { buildProfile, forYou } from '@/lib/zt/profile'
import { askCoach, saveTask } from '../../actions'

export const metadata: Metadata = { title: 'التاسك' }
export const dynamic = 'force-dynamic'
// The coach call runs inside a server action on this page.
export const maxDuration = 60

export default async function TaskPage({ params, searchParams }: { params: { key: string }; searchParams: { saved?: string; error?: string } }) {
  const task = taskByKey(params.key)
  if (!task) notFound()
  const me = await store.viewer()
  const [app, work, thread] = await Promise.all([store.getApplication(me.id), store.listWork(me.id), store.listMessages(me.id, task.key)])
  if (app?.status !== 'enrolled') redirect('/journey')
  const mine = work.find((w) => w.key === task.key)
  const passed = (k: string) => work.some((w) => w.key === k && w.status === 'passed')
  if ((task.week > 1 && !passed(`w${task.week - 1}-memo`)) || (task.key === 'w1-memo' && !passed('w1-counter'))) redirect('/journey')
  const readOnly = mine?.status === 'submitted' || mine?.status === 'passed'

  return (
    <Page>
      <div className="stack">
        <Link href="/journey" className="muted small">رجوع لرحلتي</Link>
        <h1>{task.title}</h1>
        <p>{task.brief} <Tag>بيعدّيه: {task.grader}</Tag></p>
        <div className="card stack gap-s"><h3>ليك انت</h3>{forYou(buildProfile(app.data, work), task.skill).map((line) => <p key={line} className="muted">{line}</p>)}</div>
        {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
        {searchParams.saved ? <p className="note ok" role="status">{searchParams.saved === 'sent' ? 'اتسلّم.' : 'المسودة اتحفظت.'}</p> : null}
        {mine?.coachNote ? <p className={`note ${mine.status === 'passed' ? 'ok' : ''}`}>المدرب: {mine.coachNote}</p> : null}
        <div className="split">
          <form action={saveTask} className="card stack" key={mine?.updatedAt ?? 'new'}>
            <input type="hidden" name="key" value={task.key} />
            <TaskFields task={task} content={mine?.content ?? {}} readOnly={readOnly} />
            {readOnly ? <p className="muted">{mine?.status === 'passed' ? 'عدّى.' : 'مستني المدرب.'}</p> : (
              <div className="row"><Submit value="send">سلّم</Submit><Submit value="draft" className="btn quiet">احفظ مسودة</Submit></div>
            )}
          </form>
          <aside className="card stack" id="coach">
            <h3>المساعد</h3>
            <p className="muted small">{task.help} {task.never}</p>
            {!coachConfigured() ? <p className="note small">المساعد شغال دلوقتي بتلميحات ثابتة لحد ما مفتاح الموديل يتضاف.</p> : null}
            <div className="chat" aria-live="polite">{thread.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.text}</div>)}</div>
            <form action={askCoach} className="stack gap-s" key={thread.length}>
              <input type="hidden" name="key" value={task.key} />
              <label className="small">اسأل<textarea name="question" required maxLength={1500} placeholder="واقف في إيه؟" /></label>
              <p className="hint">احفظ المسودة الأول عشان المساعد يشوفها.</p>
              <Submit className="btn quiet" busy="بيفكر…">ابعت</Submit>
            </form>
          </aside>
        </div>
      </div>
    </Page>
  )
}
