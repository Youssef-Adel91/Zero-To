import Link from 'next/link'
import { Icon } from '@/components/zt/icons'
import { Chip, Ring, Shell, ar } from '@/components/zt/ui'
import { WEEKS, weekTasks } from '@/lib/zt/program'
import { load } from './load'

const SHORT = ['السوق', 'العرض والقيمة', 'الوصول والالتزام', 'التكنولوجيا والقرار']

export default async function Home() {
  const { app, work, st, v, shell, me } = await load()
  const week = WEEKS[st.current - 1]
  const tasks = weekTasks(week.n)
  const sent = tasks.filter((t) => st.sent(t.key)).length
  const next = st.next(week.n)
  const shown = [...tasks.filter((t) => st.sent(t.key)).slice(-1), ...tasks.filter((t) => !st.sent(t.key))].slice(0, 3)
  const note = [...work].filter((w) => w.coachNote).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const memoKey = week.n === 4 ? 'w4-final' : `w${week.n}-memo`
  return (
    <Shell {...shell} active={shell.role === 'track' ? 'project' : 'home'}>
      <header>
        <h1>أهلاً يا {me.name.split(' ')[0] || 'بيك'}</h1>
        <p className="muted">فكرتك: {app.data.answers.q6 || app.data.idea.who}</p>
      </header>
      {v ? (
        <Link href="/journey/decision" className="card tint row between">
          <div><h3>قرارك اتعمد: {v.decision}</h3><p className="small muted">افتح المذكرة النهائية.</p></div>
          <Icon name="forward" />
        </Link>
      ) : null}
      <section className="card night stack l">
        <div className="row" style={{ gap: 28 }}>
          <Ring size={130} done={st.done} onDark><h2>{ar(st.done)} من ٤</h2><div className="small muted">أسابيع خلصت</div></Ring>
          <div className="grow stack s">
            <p className="small teal">الأسبوع {ar(week.n)} من ٤</p>
            <h2>{week.question}</h2>
            <p className="callout muted">{week.reading}</p>
          </div>
        </div>
        <div className="weekboxes">
          {WEEKS.map((w, i) => (
            <Link key={w.n} href={`/journey/week/${w.n}`} className="weekbox" aria-current={w.n === week.n ? 'step' : undefined}>
              <span className="small muted">الأسبوع {ar(w.n)}</span>
              <strong>{SHORT[i]}</strong>
              <span className="small teal">{st.passed(w.n === 4 ? 'w4-final' : `w${w.n}-memo`) ? 'اتقفل' : w.n === week.n ? 'دلوقتي' : ''}</span>
            </Link>
          ))}
        </div>
      </section>
      <div className="two">
        <div className="stack">
          <section className="card stack">
            <div className="row between"><h3>مهام الأسبوع</h3><span className="small muted">{ar(sent)} من {ar(tasks.length)}</span></div>
            <div className="lines">
              {shown.map((t) => (
                <Link key={t.key} href={st.locked(t) ? `/journey/week/${week.n}` : `/journey/task/${t.key}`} className="taskline">
                  <span className={`box ${st.sent(t.key) ? 'done' : ''}`}>{st.sent(t.key) ? <Icon name="check" size={14} /> : null}</span>
                  <span className="grow">{t.title}<span className="small muted" style={{ display: 'block' }}>{t.brief}</span></span>
                  <Icon name={st.locked(t) ? 'lock' : 'chevron'} size={16} />
                </Link>
              ))}
            </div>
            <Link href={`/journey/week/${week.n}`} className="btn quiet sm">كل مهام الأسبوع</Link>
          </section>
          <section className="card stack s">
            <h3>آخر رد من المدرب</h3>
            {note ? <><p>«{note.coachNote}»</p><Link href={`/journey/task/${note.key}`} className="small teal">افتح المهمة</Link></> : <p className="muted callout">لسه مفيش رد. أول ما المدرب يقرا تسليمك هيظهر هنا.</p>}
          </section>
        </div>
        <div className="stack">
          <section className="card stack s">
            <div className="row between"><h3>مذكرة الأسبوع</h3>{st.passed(memoKey) ? <Chip tone="ok">اتقيّمت</Chip> : st.sent(memoKey) ? <Chip>عند المدرب</Chip> : <Chip tone="warn">لسه</Chip>}</div>
            <p className="callout muted">صفحة واحدة: إيه اللي اتعرض، مين قال أيوه، وإيه الرقم.</p>
            <Link href={`/journey/task/${next && next.key !== memoKey ? next.key : memoKey}`} className="btn block">{next && next.key !== memoKey ? `كمّل: ${next.title}` : st.sent(memoKey) ? 'شوف المذكرة' : 'ابدأ المذكرة'}</Link>
          </section>
          <section className="card stack s">
            <h3>الجلسة</h3>
            <p className="callout muted">{week.session}</p>
            <p className="small muted">١٥٠ دقيقة. الميعاد بيوصلك من المدرب.</p>
          </section>
        </div>
      </div>
    </Shell>
  )
}
