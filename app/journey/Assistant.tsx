import { Icon } from '@/components/zt/icons'
import { Submit } from '@/components/zt/client'
import { coachConfigured } from '@/lib/zt/coach'
import type { Task } from '@/lib/zt/program'
import type { Message } from '@/lib/zt/store'
import { askCoach } from './actions'

export default function Assistant({ task, thread, from }: { task: Task; thread: Message[]; from?: 'coach' }) {
  return (
    <aside className="card stack" id="coach">
      <h3 className="row" style={{ gap: 8 }}><Icon name="spark" size={20} />المساعد</h3>
      <p className="small muted">بيقرا مهمتك ويسأل. مش بيكتب بدالك، والمدرب هو اللي بيقيّم.</p>
      <p className="callout">{task.help}</p>
      {coachConfigured() ? null : <p className="note small">شغال دلوقتي بتلميحات ثابتة لحد ما مفتاح الموديل يتضاف.</p>}
      <div className="chat" aria-live="polite">{thread.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.text}</div>)}</div>
      <p className="small muted">ردود المساعد ممكن تغلط. لو مش مقتنع، اسأل المدرب.</p>
      <form action={askCoach} className="stack s" key={thread.length}>
        <input type="hidden" name="key" value={task.key} />
        {from ? <input type="hidden" name="from" value={from} /> : null}
        <label className="f">اسأل عن المهمة دي<textarea name="question" required maxLength={1500} rows={2} /></label>
        <Submit className="btn quiet sm" busy="بيفكر…">ابعت</Submit>
      </form>
    </aside>
  )
}
