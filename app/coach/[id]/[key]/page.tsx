import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Page, Tag } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import TaskFields from '@/components/zt/TaskFields'
import * as store from '@/lib/zt/store'
import { buildProfile } from '@/lib/zt/profile'
import { taskByKey } from '@/lib/zt/program'
import { reviewTask } from '@/app/journey/actions'

export const metadata: Metadata = { title: 'مراجعة' }
export const dynamic = 'force-dynamic'

export default async function ReviewTask({ params, searchParams }: { params: { id: string; key: string }; searchParams: { error?: string } }) {
  const task = taskByKey(params.key)
  const [app, work] = await Promise.all([store.getApplication(params.id), store.listWork(params.id)])
  const mine = work.find((w) => w.key === params.key)
  if (!task || !mine || !app) notFound()
  const profile = buildProfile(app.data, work)
  return (
    <Page narrow links={[['/coach', 'المراجعة']]}>
      <div className="stack">
        <h1>{app.name}: {task.title}</h1>
        <p className="muted">{task.brief}</p>
        <div className="row">{profile.skills.map((s) => <Tag key={s.key} tone={s.level === 'challenged' ? 'ok' : s.level === 'guided' ? 'bad' : 'warn'}>{s.label} {s.value}</Tag>)}</div>
        {searchParams.error ? <p className="note bad">{searchParams.error}</p> : null}
        <div className="card stack"><TaskFields task={task} content={mine.content} readOnly /></div>
        {mine.status === 'submitted' ? (
          <form action={reviewTask} className="card stack">
            <input type="hidden" name="userId" value={app.userId} /><input type="hidden" name="key" value={task.key} />
            <label>ملاحظتك<textarea name="note" /></label>
            <div className="row"><Submit value="pass">عدّى</Submit><Submit value="return" className="btn quiet">رجّعه بتعديل</Submit></div>
          </form>
        ) : <p className="note ok">اتراجع.</p>}
      </div>
    </Page>
  )
}
