import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Page } from '@/components/zt/ui'
import { Probed, Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { emptyData, type GateData } from '@/lib/zt/types'
import { saveGate } from '../actions'

export const metadata: Metadata = { title: 'التقييم المجاني' }
export const dynamic = 'force-dynamic'

const STEPS = [['background', 'عنك'], ['idea', 'ورقة الفكرة'], ['talks', 'المحادثات'], ['questions', 'الأسئلة'], ['review', 'المراجعة']] as const

const BACKGROUND: [keyof GateData['background'], string, [string, string][]][] = [
  ['role', 'انت دلوقتي', [['student', 'طالب'], ['employee', 'موظف'], ['developer', 'مطوّر'], ['founder', 'صاحب مشروع ومعاك ميزانية'], ['other', 'غير كده']]],
  ['ideaKind', 'فكرتك أقرب لإيه؟', [['app', 'تطبيق أو موقع'], ['brand', 'منتج أو براند'], ['service', 'خدمة']]],
  ['tech', 'تقدر تبني حاجة بنفسك؟', [['none', 'لأ'], ['some', 'شوية، أو no-code'], ['builder', 'أيوه، ببني']]],
  ['selling', 'بعت حاجة لحد قبل كده؟', [['never', 'ولا مرة'], ['some', 'مرات قليلة'], ['regular', 'بشكل منتظم']]],
  ['hours', 'وقتك في الأسبوع', [['under5', 'أقل من ٥ ساعات'], ['5to10', 'من ٥ لـ١٠'], ['over10', 'أكتر من ١٠']]],
]

export default async function Gate({ searchParams }: { searchParams: { step?: string; error?: string } }) {
  const me = await store.viewer()
  const app = await store.getApplication(me.id)
  if (app && !['draft', 'not_yet'].includes(app.status)) redirect('/journey')
  const d = app?.data ?? emptyData()
  const at = Math.max(0, STEPS.findIndex(([k]) => k === searchParams.step))
  const step = STEPS[at][0]
  const a = d.answers
  const missing = [
    !Object.values(d.background).every(Boolean) && 'أسئلة «عنك»',
    !(d.idea.who && d.idea.today && d.idea.gap) && 'ورقة الفكرة',
    d.conversations.filter((c) => c.person).length < 5 && `المحادثات (${d.conversations.filter((c) => c.person).length} من ٥)`,
    !(a.q6 && a.q7a && a.q7b && a.q8did && a.q9person && a.q10choice) && 'الأسئلة المكتوبة',
  ].filter(Boolean) as string[]

  return (
    <Page narrow>
      <div className="stack">
        <nav className="row gap-s" aria-label="خطوات التقييم">
          {STEPS.map(([k, label], i) => <Link key={k} href={`/journey/gate?step=${k}`} className={`tag ${i === at ? 'ok' : ''}`} aria-current={i === at ? 'step' : undefined}>{label}</Link>)}
        </nav>
        {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
        <form action={saveGate} className="stack" key={step}>
          <input type="hidden" name="step" value={step} />

          {step === 'background' ? (
            <>
              <h1>الأول، عنك</h1>
              <p className="muted">دي مش بتأثر على النتيجة. بتخلّي المساعدة في التاسكات على قدك.</p>
              <div className="card stack">
                {BACKGROUND.map(([key, label, options]) => (
                  <label key={key}>{label}
                    <select name={key} defaultValue={d.background[key]} required>
                      <option value="">اختار</option>
                      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </>
          ) : null}

          {step === 'idea' ? (
            <>
              <h1>ورقة الفكرة</h1>
              <div className="card stack gap-s">
                <h3>قبل ما تكتب: المشكلة مش الفكرة</h3>
                <p className="muted">«تطبيق لحجز الملاعب» فكرة. «كابتن الفريق بيلف على ٤ ملاعب بالتليفون كل أسبوع» مشكلة. اسأل الناس عن آخر مرة حصلت، مش عن رأيهم في فكرتك. اللي عمله أو دفعه دليل، و«هبقى أجرّبه» مش دليل.</p>
              </div>
              <div className="card stack">
                <Probed name="who" probeKey="who" label="مين عنده المشكلة؟" value={d.idea.who} required />
                <Probed name="today" probeKey="today" label="بيعمل إيه دلوقتي؟" value={d.idea.today} long required />
                <Probed name="gap" probeKey="gap" label="وليه ده مش كفاية؟" value={d.idea.gap} long required />
              </div>
            </>
          ) : null}

          {step === 'talks' ? (
            <>
              <h1>خمس محادثات «آخر مرة»</h1>
              <p className="muted">ناس من بره دايرتك القريبة. اكتب اللي حصل، وجملة بالحرف. تقدر تحفظ وترجع تكمّل.</p>
              {[0, 1, 2, 3, 4].map((i) => {
                const c = d.conversations[i]
                return (
                  <fieldset key={i} className="card stack">
                    <legend className="tag">محادثة {i + 1}</legend>
                    <div className="cols">
                      <label>الشخص<input name={`c${i}.person`} defaultValue={c?.person} /></label>
                      <label>عرفته منين<input name={`c${i}.source`} defaultValue={c?.source} /></label>
                      <label>آخر مرة حصلت امتى<input name={`c${i}.when`} defaultValue={c?.when} /></label>
                    </div>
                    <Probed name={`c${i}.action`} probeKey="action" label="عمل أو دفع إيه؟" value={c?.action} />
                    <Probed name={`c${i}.quote`} probeKey="quote" label="اقتباس بالحرف" value={c?.quote} long />
                  </fieldset>
                )
              })}
            </>
          ) : null}

          {step === 'questions' ? (
            <>
              <h1>خمس أسئلة</h1>
              <div className="card stack">
                <Probed name="q6" probeKey="q6" label="المشكلة في جملة واحدة، من غير الحل بتاعك" value={a.q6} long />
              </div>
              <div className="card stack">
                <h3>قناتين توصل منهم لـ٢٠ واحد</h3>
                <div className="cols">
                  <label>القناة الأولى<input name="q7a" defaultValue={a.q7a} /></label>
                  <label>لينك أو عنوان<input name="q7aLink" defaultValue={a.q7aLink} /></label>
                  <label>القناة التانية<input name="q7b" defaultValue={a.q7b} /></label>
                  <label>لينك أو عنوان<input name="q7bLink" defaultValue={a.q7bLink} /></label>
                </div>
                <label>مين من الخمسة جبته من هناك؟<input name="q7from" defaultValue={a.q7from} /></label>
              </div>
              <div className="card stack">
                <h3>هوقّف أو هغيّر لو أقل من ___ من ___ عملوا ___</h3>
                <div className="cols">
                  <label>أقل من<input name="q8x" inputMode="numeric" defaultValue={a.q8x} /></label>
                  <label>من<input name="q8of" inputMode="numeric" defaultValue={a.q8of} /></label>
                </div>
                <Probed name="q8did" probeKey="q8did" label="عملوا إيه؟" value={a.q8did} />
              </div>
              <div className="card stack">
                <Probed name="q9person" probeKey="q9person" label="مين بالظبط هيدفع؟" hint="شخص، مش جهة." value={a.q9person} />
                <label>رقم المحادثة اللي شبهه<select name="q9row" defaultValue={a.q9row}><option value="">اختار</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
              </div>
              <div className="card stack">
                <label>عايز تطلع من البرنامج بإيه؟
                  <select name="q10choice" defaultValue={a.q10choice}>
                    <option value="">اختار</option><option value="evidence">دليل وقرار</option><option value="working">نسخة أولى شغالة</option><option value="learn">أتعلم أبني</option><option value="funding">تمويل</option>
                  </select>
                </label>
                <label>ليه؟<input name="q10why" defaultValue={a.q10why} /></label>
              </div>
            </>
          ) : null}

          {step === 'review' ? (
            <>
              <h1>قبل ما تبعت</h1>
              {missing.length ? <p className="note">لسه ناقص: {missing.join('، ')}.</p> : <p className="note ok">كله مكتمل. بعد الإرسال مش هتقدر تعدّل.</p>}
              <p className="muted">النظام بيعلّم على كل بند «عدّى» أو «على الحد» أو «ما عدّاش»، ومؤسس بيأكد قبل ما توصلك النتيجة.</p>
            </>
          ) : null}

          <div className="row">
            {step === 'review'
              ? (missing.length ? null : <Submit value="send">ابعت للمراجعة</Submit>)
              : <><Submit value="next">احفظ وكمّل</Submit><Submit value="stay" className="btn quiet">احفظ بس</Submit></>}
          </div>
        </form>
      </div>
    </Page>
  )
}
