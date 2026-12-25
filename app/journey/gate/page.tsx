import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icon, Mark, type IconName } from '@/components/zt/icons'
import { Checks, Chip, Phone, ar } from '@/components/zt/ui'
import { Asked, Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { judgeConversation, PAID } from '@/lib/zt/gate'
import { emptyData, type Conversation } from '@/lib/zt/types'
import { saveGate } from '../actions'

export const metadata: Metadata = { title: 'البوابة' }
export const dynamic = 'force-dynamic'

const at = (s: string) => `/journey/gate?s=${s}`

const INTRO: [IconName, string, string][] = [
  ['memo', 'صفحة الفكرة', 'المشكلة، مين بيعانيها، وبيحلوها إزاي دلوقتي.'],
  ['chat', 'خمس محادثات «آخر مرة»', 'تسأل ناس حقيقيين عن آخر مرة المشكلة حصلتلهم.'],
  ['tasks', 'خمس أسئلة مكتوبة', 'س٦ لـس١٠، ومنها: مين هيدفع لك؟'],
]

function talkChip(c: Conversation, n: number) {
  if (judgeConversation(c, n).verdict === 'fail') return <Chip tone="warn">ضعيفة</Chip>
  return PAID.some((w) => c.action.includes(w)) ? <Chip tone="ok">فيها دفع</Chip> : <Chip>مفيش دفع</Chip>
}

export default async function Gate({ searchParams }: { searchParams: { s?: string; i?: string; error?: string } }) {
  const me = await store.viewer()
  const app = await store.getApplication(me.id)
  if (app && !['draft', 'not_yet'].includes(app.status)) redirect('/journey')
  const d = app?.data ?? emptyData()
  const a = d.answers
  const step = searchParams.s ?? (app ? 'talks' : 'intro')
  const error = searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null
  const count = d.conversations.filter((c) => c.person).length
  const hidden = (s: string, next: string) => (<><input type="hidden" name="step" value={s} /><input type="hidden" name="next" value={next} /></>)

  if (step === 'intro') {
    return (
      <Phone>
        <span style={{ color: 'var(--ring)', marginTop: 24 }}><Mark size={56} /></span>
        <h1>البوابة</h1>
        <p className="lead">قبل البرنامج، بنشوف فكرتك جاهزة ولا لسه. ده ببلاش، وبيتعمل على مهلك.</p>
        <div className="card lines">
          {INTRO.map(([icon, title, text]) => (
            <div key={title} className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <span className="iconbox plainbox"><Icon name={icon} /></span>
              <div><h3>{title}</h3><p className="small muted">{text}</p></div>
            </div>
          ))}
        </div>
        <p className="small muted row between" style={{ flexWrap: 'nowrap' }}>المساعد بيساعدك تكتب، والقرار بيقراه إنسان. <Icon name="info" size={17} /></p>
        <div className="bottom">
          <Link href={at('read')} className="btn block">ابدأ صفحة الفكرة <Icon name="forward" size={18} /></Link>
          <p className="small muted">بيتحفظ أول بأول، تقدر تكمل بعدين.</p>
        </div>
      </Phone>
    )
  }

  if (step === 'read') {
    return (
      <Phone back={at('intro')} label="قبل ما تبدأ">
        <h1>المشكلة مش الفكرة</h1>
        <p className="lead">الفكرة هي الحل اللي في دماغك. المشكلة حاجة بتحصل لناس حقيقيين، وبيعملوا حاجة عشانها دلوقتي. البوابة بتدوّر على التانية.</p>
        <div className="card stack s">
          <h3>قالب أول رسالة</h3>
          <p className="callout muted">«أهلاً [الاسم]، بسأل ناس عن [الموقف]. آخر مرة حصلك كده كانت امتى؟ عندك ١٠ دقايق؟»</p>
        </div>
        <div className="card stack">
          <h3>هتلاقي الناس فين</h3>
          <Checks quiet items={['جروبات فيسبوك وواتساب للمجال نفسه', 'المحلات والأماكن اللي بيشتغلوا فيها', 'معارف معارفك، مش أصحابك المقرّبين']} />
        </div>
        <div className="bottom"><Link href={at('idea')} className="btn block">قريت، ابدأ صفحة الفكرة <Icon name="forward" size={18} /></Link></div>
      </Phone>
    )
  }

  if (step === 'idea') {
    return (
      <Phone back={at('read')} label="الخطوة ١ من ٤: ورقة الفكرة" step={1}>
        <h1>ورقة الفكرة</h1>
        {error}
        <form action={saveGate}>
          {hidden('idea', 'talks')}
          <Asked fields={[
            { name: 'who', probeKey: 'who', label: 'مين عنده المشكلة؟', value: d.idea.who, placeholder: 'أصحاب محلات الملابس' },
            { name: 'today', probeKey: 'today', label: 'بيعمل إيه دلوقتي؟', value: d.idea.today, placeholder: 'بيرد على الواتساب بنفسه آخر اليوم' },
            { name: 'gap', probeKey: 'gap', label: 'وليه ده مش كفاية؟', value: d.idea.gap, placeholder: 'الزبون بيزهق ويشتري من حد تاني' },
          ]} />
          <div className="bottom"><Submit className="btn block">التالي: المحادثات <Icon name="forward" size={18} /></Submit></div>
        </form>
      </Phone>
    )
  }

  if (step === 'talk') {
    const i = Math.min(Math.max(0, Number(searchParams.i ?? count) || 0), 4)
    const c = d.conversations[i]
    return (
      <Phone back={at('talks')} label={`محادثة ${ar(i + 1)} من ٥`} step={2}>
        <h1>سجّل محادثة</h1>
        {error}
        <form action={saveGate} key={i}>
          {hidden('talk', 'talks')}
          <input type="hidden" name="i" value={i} />
          <Asked fields={[
            { name: 'person', probeKey: 'person', label: 'الشخص', value: c?.person, placeholder: 'هالة، محل إكسسوارات' },
            { name: 'source', probeKey: 'source', label: 'عرفته منين؟', value: c?.source, placeholder: 'جروب تجار العتبة' },
            { name: 'when', probeKey: 'when', label: 'آخر مرة حصلت امتى؟', value: c?.when, placeholder: 'الأسبوع اللي فات' },
            { name: 'action', probeKey: 'action', label: 'عمل أو دفع إيه؟', value: c?.action, placeholder: 'دفعت لبنت أختها ترد يومين' },
            { name: 'quote', probeKey: 'quote', label: 'اقتباس حرفي', value: c?.quote, long: true, help: 'بكلامها هي، مش بتلخيصك.', placeholder: '«أنا بصحى ألاقي ٤٠ رسالة»' },
          ]} />
          <div className="bottom"><Submit className="btn block">احفظ المحادثة</Submit></div>
        </form>
      </Phone>
    )
  }

  if (step === 'talks') {
    return (
      <Phone back={at('idea')} label="الخطوة ٢ من ٤: المحادثات" step={2}>
        <h1>خمس محادثات «آخر مرة»</h1>
        <p className="lead">اسأل عن آخر مرة حصلت، مش «هل ممكن تستخدم».</p>
        {error}
        <p><strong style={{ fontSize: 18 }}>{ar(count)} من ٥</strong> <span className="small muted">اتسجلت</span></p>
        {count ? (
          <div className="card lines">
            {d.conversations.map((c, i) => (
              <Link key={i} href={`${at('talk')}&i=${i}`} className="row between" style={{ flexWrap: 'nowrap' }}>
                <div className="grow"><strong>{c.person}</strong><p className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>آخر مرة: {c.when || '—'}{c.action ? `، ${c.action}` : ''}</p></div>
                {talkChip(c, i + 1)}
                <Icon name="chevron" size={16} />
              </Link>
            ))}
          </div>
        ) : null}
        {count < 5 ? <Link href={`${at('talk')}&i=${count}`} className="btn dashed block">سجّل محادثة <Icon name="plus" size={18} /></Link> : null}
        <p className="small muted">«ضعيفة» يعني مفيش موقف حقيقي. مش غلط، بس مش بتتحسب.</p>
        <div className="bottom">
          {count < 5
            ? <Link href={`${at('talk')}&i=${count}`} className="btn block">فاضل {ar(5 - count)}، كمّل</Link>
            : <Link href={at('q6')} className="btn block">التالي: الأسئلة <Icon name="forward" size={18} /></Link>}
        </div>
      </Phone>
    )
  }

  const q = (s: string, prev: string, next: string, n: string, title: string, lead: string, fields: React.ReactNode, send?: boolean) => (
    <Phone back={at(prev)} label={`الخطوة ٣ من ٤: س${n}`} step={3}>
      <h1>{title}</h1>
      {lead ? <p className="lead">{lead}</p> : null}
      {error}
      <form action={saveGate} key={s}>
        {hidden(s, next)}
        {fields}
        <div className="bottom">
          <Submit className="btn block" value={send ? 'send' : 'next'}>{send ? 'ابعت للمراجعة' : 'السؤال الجاي'} <Icon name="forward" size={18} /></Submit>
        </div>
      </form>
    </Phone>
  )

  if (step === 'q6') {
    return q('q6', 'talks', 'q7', '٦', 'اكتب المشكلة في جملة واحدة', 'من غير تطبيقك ولا أي حل.',
      <Asked fields={[{ name: 'q6', probeKey: 'q6', label: 'المشكلة', value: a.q6, long: true }]} />)
  }
  if (step === 'q7') {
    return q('q7', 'q6', 'q8', '٧', 'قناتين هتلاقي فيهم ٢٠ واحد', 'بالاسم واللينك، وجبت منهم حد من الخمسة ولا لأ.',
      <>
        <label className="f">القناة الأولى<input name="q7a" defaultValue={a.q7a} placeholder="جروب تجار العتبة على فيسبوك" /></label>
        <label className="f">اللينك<input name="q7aLink" defaultValue={a.q7aLink} placeholder="facebook.com/groups/…" /></label>
        <label className="f">القناة التانية<input name="q7b" defaultValue={a.q7b} placeholder="محلات شارع فيصل، بالزيارة" /></label>
        <label className="f">لينكها أو عنوانها<input name="q7bLink" defaultValue={a.q7bLink} /></label>
        <label className="f">جبت منها حد من الخمسة؟<input name="q7from" defaultValue={a.q7from} placeholder="أيوه: أحمد وهالة" /></label>
      </>)
  }
  if (step === 'q8') {
    return q('q8', 'q7', 'q9', '٨', 'إمتى هتوقّف أو تغيّر؟', 'اكتبه دلوقتي قبل ما تتعلّق بالفكرة.',
      <>
        <label className="f">هوقّف أو هغيّر الفكرة لو<input name="q8x" defaultValue={a.q8x} placeholder="أقل من ٥" /></label>
        <label className="f">من<input name="q8of" inputMode="numeric" defaultValue={a.q8of} placeholder="٢٠" /></label>
        <Asked fields={[{ name: 'q8did', probeKey: 'q8did', label: 'عملوا', value: a.q8did, placeholder: 'التزموا بميعاد تجربة أو دفعوا عربون' }]} />
      </>)
  }
  if (step === 'q9') {
    return q('q9', 'q8', 'q10', '٩', 'مين بالظبط اللي هيدفع لك؟', 'شخص مش جهة، ورقم الصف في دفترك اللي بيشبهه.',
      <>
        <Asked fields={[{ name: 'q9person', probeKey: 'q9person', label: 'الشخص', value: a.q9person, placeholder: 'صاحب المحل اللي بيرد بنفسه' }]} />
        <label className="f">رقم الصف في الدفتر
          <select name="q9row" defaultValue={a.q9row}>
            <option value="">اختار</option>
            {d.conversations.map((c, i) => <option key={i} value={i + 1}>{ar(i + 1)} ({c.person})</option>)}
          </select>
          <span className="help">لو مفيش صف بيشبهه، محتاج محادثة زيادة.</span>
        </label>
      </>)
  }
  if (step === 'q10') {
    return q('q10', 'q9', 'q10', '١٠', 'عايز تطلع بإيه؟', '',
      <>
        <fieldset className="stack" style={{ border: 0, padding: 0, margin: 0 }}>
          {[['evidence', 'دليل إن ناس هتدفع قبل ما أبني'], ['working', 'نسخة شغالة'], ['learn', 'أتعلم أبني'], ['funding', 'تمويل']].map(([v, l]) => (
            <label key={v} className="radio"><input type="radio" name="q10choice" value={v} defaultChecked={a.q10choice === v} />{l}</label>
          ))}
        </fieldset>
        <label className="f">وليه؟<input name="q10why" defaultValue={a.q10why} placeholder="مش عايز أصرف على تطبيق محدش هيشتريه" /></label>
      </>, true)
  }
  redirect(at('intro'))
}
