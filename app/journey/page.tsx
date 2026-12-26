import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/zt/icons'
import { Checks, Chip, Phone, Ring, ar } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { judgeGate } from '@/lib/zt/gate'
import { slotLabel } from '@/lib/zt/slots'
import Home from './Home'

export const metadata: Metadata = { title: 'رحلتي' }
export const dynamic = 'force-dynamic'

/** One address for the participant: the gate result until enrolled, then the program home. */
export default async function Journey() {
  const me = await store.viewer()
  const app = await store.getApplication(me.id)
  if (!app || app.status === 'draft') redirect('/journey/gate')

  if (app.status === 'enrolled') {
    if (!(await store.getExtra(me.id, 'welcome'))) redirect('/journey/welcome')
    return <Home />
  }

  const s = judgeGate(app.data)
  const note = app.decisionNote ? <p className="note">{app.decisionNote}</p> : null
  const talks = app.data.conversations.filter((c) => c.person).length
  const passed = s.items.filter((i) => i.verdict === 'pass').length

  if (app.status === 'submitted') {
    return (
      <Phone label="الخطوة ٤ من ٤: المراجعة" step={4}>
        <h1>طلبك اتبعت</h1>
        <p className="lead">النظام بيعلّم على عشر بنود، وواحد من المؤسسين بيقرا ويقرر. مفيش قرار أوتوماتيك.</p>
        <div className="card stack s">
          <h3>البنود العشرة</h3>
          <p className="callout muted">١ لـ٥ من دفتر المحادثات</p>
          <p className="callout muted">٦ لـ١٠ من إجاباتك</p>
          <div><Chip>قيد المراجعة</Chip></div>
        </div>
        <div className="card stack s">
          <h3>ممكن يطلع</h3>
          <div className="row"><span>تدخل على طول</span><Chip tone="ok">يدخل</Chip></div>
          <div className="row"><span>ميتينج نص ساعة</span><Chip>مكالمة</Chip></div>
          <div className="row"><span>رسالة برقم البند</span><Chip tone="warn">لسه</Chip></div>
        </div>
        <div className="bottom"><Link href="/" className="btn block">تمام</Link><p className="small muted">النتيجة هتظهر هنا لما تدخل تاني.</p></div>
      </Phone>
    )
  }

  if (app.status === 'enter') {
    const seat = await store.getExtra(me.id, 'seat')
    return (
      <Phone night>
        <div className="stack l" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 24 }}>
          <Ring size={180} onDark><div className="small muted">الأسبوع ١</div><h2>قريب</h2></Ring>
          <Chip tone="ok">البوابة: يدخل</Chip>
          <h1>فكرتك جاهزة للأربع أسابيع.</h1>
          <p className="lead">واحد من المؤسسين قرا طلبك ووافق.</p>
        </div>
        {note}
        <div className="card lines" style={{ background: '#0d1c27' }}>
          <div className="kv"><span className="muted">محادثات «آخر مرة»</span><b>{ar(talks)} من ٥</b></div>
          <div className="kv"><span className="muted">البنود المتحققة</span><b>{ar(passed)} من ١٠</b></div>
          <div className="kv"><span className="muted">الدافع محدد</span><b>{s.items[8].verdict === 'pass' ? 'أيوه' : 'محتاج توضيح'}</b></div>
        </div>
        <div className="bottom">
          {seat ? <p className="note ok">طلب مكانك وصل. هنأكده ونفتحلك الأسبوع الأول.</p> : <Link href="/journey/enroll" className="btn signal block">احجز مكانك في الدفعة <Icon name="forward" size={18} /></Link>}
        </div>
      </Phone>
    )
  }

  if (app.status === 'meeting') {
    const booking = await store.getExtra(me.id, 'booking')
    const ask = s.items.filter((i) => i.verdict !== 'pass').map((i) => `${i.label}: ${i.reason}`)
    return (
      <Phone>
        <div><Chip>البوابة: محتاجين نتكلم</Chip></div>
        <h1>قريب، بس فيه حاجة محتاجة كلام.</h1>
        <p className="lead">ميتينج نص ساعة مع مؤسس يحسمها.</p>
        {note}
        {ask.length ? (
          <div className="card stack">
            <p className="row muted" style={{ gap: 8 }}><Icon name="phone" size={18} />اللي هنسأل عنه</p>
            <Checks items={ask} />
          </div>
        ) : null}
        <div className="bottom">
          {booking ? <p className="note ok">ميعادك: {slotLabel(booking.slot)}. اللينك هيوصلك قبلها.</p> : <Link href="/journey/book" className="btn block">اختار ميعاد المكالمة <Icon name="forward" size={18} /></Link>}
          <p className="small muted">المكالمة مجانية ومش بيع.</p>
        </div>
      </Phone>
    )
  }

  const failed = s.items.filter((i) => i.verdict !== 'pass')
  const first = failed.find((i) => i.verdict === 'fail') ?? failed[0]
  return (
    <Phone>
      <div><Chip tone="warn">البوابة: لسه</Chip></div>
      <h1>لسه بدري على البرنامج، وده مش حكم على الفكرة.</h1>
      {note}
      {first ? (
        <div className="card amber stack s">
          <p className="small" style={{ color: 'var(--amber)', fontWeight: 600 }}>بند {ar(first.n)} ما عدّاش</p>
          <p>{first.label}: {first.reason}</p>
        </div>
      ) : null}
      {failed.length ? (
        <div className="card stack">
          <h3>تعيدها إزاي</h3>
          <Checks quiet items={failed.filter((i) => i.fix).map((i) => `بند ${ar(i.n)}: ${i.fix}`)} />
        </div>
      ) : null}
      <div className="bottom"><Link href={`/journey/gate?s=${first && first.n > 5 ? `q${first.n}` : 'talks'}`} className="btn block">{first && first.n > 5 ? 'ارجع للسؤال' : 'ارجع للمحادثات'} <Icon name="forward" size={18} /></Link></div>
    </Phone>
  )
}
