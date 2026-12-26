import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Head, Shell } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { saveExtra } from '../actions'
import { load } from '../load'

export const metadata: Metadata = { title: 'السمارت ماتشينج' }
export const dynamic = 'force-dynamic'

const LIST = ['مطوّر', 'مصمم', 'تسويق', 'مبيعات', 'محاسبة', 'قانون', 'خبرة في مجال', 'عملاء تجربة']

export default async function Matching({ searchParams }: { searchParams: { saved?: string; error?: string } }) {
  const { me, v, shell } = await load()
  if (!v) redirect('/journey')
  const mine = await store.getExtra(me.id, 'match')
  return (
    <Shell {...shell} active={shell.role === 'track' ? 'community' : 'home'}>
      <Head eyebrow="للأعضاء" title="السمارت ماتشينج" lead="اكتب كل شهر محتاج إيه وتقدر تدّي إيه. محدش بيقلّب في الأعضاء." />
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      {searchParams.saved ? <p className="note ok">اتسجل.</p> : null}
      <div className="two">
        <div className="stack">
          <form action={saveExtra} className="card stack" key={mine?.at ?? 'new'}>
            <input type="hidden" name="kind" value="match" />
            {([['need', 'محتاج'], ['give', 'أقدر أدّي']] as const).map(([name, label]) => (
              <label key={name} className="f">{label}<select name={name} required defaultValue={mine?.[name] ?? ''}><option value="">من القايمة</option>{LIST.map((x) => <option key={x}>{x}</option>)}</select></label>
            ))}
            <Submit>احفظ</Submit>
          </form>
          <p className="card tint">ترشيح الشهر: لسه مفيش. التعريف ما بيحصلش إلا لما الاتنين يوافقوا.</p>
        </div>
        <p className="card callout muted">السقف: تعريف واحد داخل وواحد طالع. المسؤول بيعرّف بس، مش بيرتّب مواعيد.</p>
      </div>
    </Shell>
  )
}
