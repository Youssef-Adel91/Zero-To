import type { Metadata } from 'next'
import Link from 'next/link'
import { Page, Ring, Tag } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { buildProfile } from '@/lib/zt/profile'
import { DECISIONS, WEEKS, weekTasks } from '@/lib/zt/program'
import type { Work } from '@/lib/zt/types'

export const metadata: Metadata = { title: 'رحلتي' }
export const dynamic = 'force-dynamic'

const STATE = { draft: ['مسودة', undefined], submitted: ['مستني المدرب', 'warn'], passed: ['عدّى', 'ok'], returned: ['محتاج تعديل', 'bad'] } as const
const LEVEL = { guided: 'محتاج خطوة خطوة', coached: 'ماشي ومحتاج ملاحظات', challenged: 'قوي' } as const

const ar = (n: number) => n.toLocaleString('ar-EG')

export default async function Journey() {
  const me = await store.viewer()
  const [app, work] = await Promise.all([store.getApplication(me.id), store.listWork(me.id)])
  const status = app?.status ?? 'draft'
  const byKey = new Map<string, Work>(work.map((w) => [w.key, w]))
  const passed = (k: string) => byKey.get(k)?.status === 'passed'
  const doneWeeks = [1, 2, 3, 4].filter((n) => passed(n === 4 ? 'w4-final' : `w${n}-memo`)).length
  const current = Math.min(4, doneWeeks + 1)

  if (status !== 'enrolled') {
    const card = {
      draft: ['التقييم المجاني', 'عشر بنود. تقدر تحفظ وترجع في أي وقت.', app ? 'كمّل التقييم' : 'ابدأ التقييم'],
      submitted: ['طلبك اتبعت', 'مؤسس هيراجع العشر بنود ويأكد النتيجة. هتلاقيها هنا.', ''],
      enter: ['عدّيت البوابة', 'اللي فاضل تأكيد مكانك. تفاصيل الحجز هنبعتهالك، والسعر لسه بيتحدد.', ''],
      meeting: ['محتاجين نتكلم ٣٠ دقيقة', 'في بند أو اتنين على الحد، ومؤسس عايز يسمعك.', ''],
      not_yet: ['لسه', 'صلّح البنود اللي تحت وابعت تاني.', 'عدّل وابعت تاني'],
      enrolled: ['', '', ''],
    }[status]
    return (
      <Page narrow>
        <div className="stack">
          <h1>أهلاً {me.name}</h1>
          <div className="card stack">
            <h2>{card[0]}</h2>
            <p className="muted">{card[1]}</p>
            {app?.decisionNote ? <p className="note">{app.decisionNote}</p> : null}
            {status === 'meeting' && app?.meetingTimes ? <p className="note ok">المواعيد المتاحة: {app.meetingTimes}</p> : null}
            {card[2] ? <div><Link href="/journey/gate" className="btn">{card[2]}</Link></div> : null}
          </div>
        </div>
      </Page>
    )
  }

  const profile = buildProfile(app!.data, work)
  const final = byKey.get('w4-final')
  return (
    <Page>
      <div className="stack gap-l">
        <section className="night row between">
          <div className="stack gap-s">
            <p className="muted">الأسبوع {ar(current)} من ٤</p>
            <h1>{final?.status === 'passed' ? `قرارك: ${String(final.content.decision ?? '')}` : WEEKS[current - 1].question}</h1>
            <p className="muted">{final?.status === 'passed' ? (final.content.decision === DECISIONS.stop ? 'خد الدليل معاك، وتقدر ترجع بفكرة جديدة.' : 'ورقة البناء بتاعتك جاهزة في أسبوع ٤.') : WEEKS[current - 1].reading}</p>
          </div>
          <Ring size={150} done={doneWeeks} dot={current} onDark />
        </section>
        <div className="split">
          <div className="stack">
            {WEEKS.map((w) => {
              const locked = w.n > 1 && !passed(`w${w.n - 1}-memo`)
              return (
                <section key={w.n} className="stack gap-s">
                  <div className="row between"><h2>أسبوع {ar(w.n)}: {w.title}</h2>{locked ? <Tag>بيفتح بعد مذكرة أسبوع {ar(w.n - 1)}</Tag> : null}</div>
                  <div className="list">
                    {weekTasks(w.n).map((t) => {
                      const state = byKey.get(t.key)?.status
                      const blocked = locked || (t.key === 'w1-memo' && !passed('w1-counter'))
                      const body = (<><div><strong>{t.title}</strong><p className="muted small">{t.brief}</p></div>{state ? <Tag tone={STATE[state][1]}>{STATE[state][0]}</Tag> : <Tag>{blocked ? 'مقفول' : 'لسه'}</Tag>}</>)
                      return blocked ? <div key={t.key} className="muted">{body}</div> : <Link key={t.key} href={`/journey/task/${t.key}`}>{body}</Link>
                    })}
                  </div>
                </section>
              )
            })}
          </div>
          <aside className="card stack">
            <h3>صورتك عند المساعد</h3>
            <p className="muted small">من تقييمك الأول ومراجعات المدرب. بتحدد المساعدة اللي بتاخدها.</p>
            {profile.skills.map((s) => (
              <div key={s.key} className="stack gap-s">
                <div className="row between small"><span>{s.label}</span><span className="muted">{LEVEL[s.level]}</span></div>
                <div className="zbar"><i style={{ width: `${s.value}%` }} /></div>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </Page>
  )
}
