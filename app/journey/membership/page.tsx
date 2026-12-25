import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Head, Shell } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { saveExtra } from '../actions'
import { load } from '../load'

export const metadata: Metadata = { title: 'العضوية' }
export const dynamic = 'force-dynamic'

export default async function Membership({ searchParams }: { searchParams: { saved?: string } }) {
  const { me, v, shell } = await load()
  if (!v) redirect('/journey')
  const choice = await store.getExtra(me.id, 'membership')
  return (
    <Shell {...shell} active={shell.role === 'track' ? 'community' : 'home'}>
      <Head eyebrow="بعد الـ٣ شهور" title="العضوية المدفوعة" lead="الشهور المجانية الأول. الاشتراك اختياري." />
      <div className="cards">
        <section className="card stack s"><h3>السمارت ماتشينج</h3><p className="callout muted">تعريف واحد داخل وواحد طالع لكل عضو.</p></section>
        <section className="card stack s"><h3>الإيفنتس</h3><p className="callout muted">للأعضاء.</p></section>
        <section className="card stack s"><h3>السعر</h3><p className="callout muted">[لسه بيتحدد]</p></section>
      </div>
      {searchParams.saved || choice ? <p className="note ok">اختيارك اتسجل{choice?.answer === 'yes' ? ': عايز تشترك. مفيش أي خصم قبل ما السعر يتعلن وتوافق عليه.' : ': مش دلوقتي.'}</p> : null}
      <div className="row">
        {[['yes', 'عايز أشترك', 'btn'], ['no', 'مش دلوقتي', 'btn quiet']].map(([answer, label, cls]) => (
          <form key={answer} action={saveExtra}><input type="hidden" name="kind" value="membership" /><input type="hidden" name="answer" value={answer} /><Submit className={cls}>{label}</Submit></form>
        ))}
      </div>
    </Shell>
  )
}
