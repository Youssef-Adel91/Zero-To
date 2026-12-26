import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Head, Shell } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { saveExtra } from '../actions'
import { load } from '../load'

export const metadata: Metadata = { title: 'الكوميونيتي' }
export const dynamic = 'force-dynamic'

export default async function Community({ searchParams }: { searchParams: { saved?: string; error?: string } }) {
  const { me, v, shell } = await load()
  if (!v) redirect('/journey')
  const number = await store.getExtra(me.id, 'number')
  return (
    <Shell {...shell} active={shell.role === 'track' ? 'community' : 'home'}>
      <Head eyebrow="٣ شهور مجاناً" title="الكوميونيتي" lead="لكل اللي خلّصوا البرنامج، أيًا كان قرارهم." />
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      {searchParams.saved ? <p className="note ok">رقمك اتسجل.</p> : null}
      <div className="two">
        <div className="stack">
          <div className="cards">
            <section className="card stack s"><h3>كلينيك الشهر</h3><p className="callout muted">٣ حالات، كل حالة ٢٠ دقيقة.</p></section>
            <section className="card stack s"><h3>ديمو كل ٣ شهور</h3><p className="callout muted">٤ خريجين: اتنين كمّلوا واتنين وقفوا. رقم قبل ورقم بعد.</p></section>
            <section className="card stack s"><h3>رقم الشهر</h3><p className="callout muted">اللي ما كتبش رقمه ما يحضرش.</p></section>
          </div>
          <form action={saveExtra} className="card stack s" key={number?.at ?? 'new'}>
            <input type="hidden" name="kind" value="number" />
            <label className="f">رقم الشهر<input name="number" required maxLength={200} defaultValue={number?.number} placeholder="مثلاً: ٤ عملاء دفعوا" /></label>
            <Submit>اكتب رقم الشهر</Submit>
          </form>
        </div>
        <div className="stack">
          <section className="card stack s"><h3>بنك الحالات</h3><p className="callout muted">حالات الكلينيك بتتجمع هنا بعد كل شهر.</p></section>
          <section className="card stack s"><h3>مراجعة البوابة</h3><p className="callout muted">لو عدّيت البوابة، تقدر تراجع طلبات الدفعة الجديدة بمقابل.</p></section>
          <Link href="/journey/membership" className="btn quiet block">بعد الـ٣ شهور</Link>
          <Link href="/journey/matching" className="btn quiet block">السمارت ماتشينج</Link>
        </div>
      </div>
    </Shell>
  )
}
