import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/zt/icons'
import { Phone } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { holdSeat } from '../actions'

export const metadata: Metadata = { title: 'احجز مكانك' }
export const dynamic = 'force-dynamic'

export default async function Enroll({ searchParams }: { searchParams: { error?: string } }) {
  const me = await store.viewer()
  const app = await store.getApplication(me.id)
  if (app?.status !== 'enter' || (await store.getExtra(me.id, 'seat'))) redirect('/journey')
  return (
    <Phone back="/journey" label="الحجز" step={4}>
      <h1>احجز مكانك</h1>
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      <div className="card lines">
        <div className="kv"><span className="muted">الدفعة</span><b>هتتحدد</b></div>
        <div className="kv"><span className="muted">البداية</span><b>هتتحدد</b></div>
        <div className="kv"><span className="muted">المدة</span><b>٤ أسابيع</b></div>
        <div className="kv"><span className="muted">المدرب</span><b>هيتحدد بعد الحجز</b></div>
      </div>
      <div className="card tint stack s">
        <p className="row teal" style={{ fontWeight: 600, gap: 8 }}>تمن البرنامج <Icon name="coin" size={18} /></p>
        <h2>[السعر لسه بيتحدد]</h2>
        <p className="callout">شامل الأربع أسابيع و٣ شهور كوميونيتي. تنفيذ «ابني معانا» مش داخل فيه.</p>
      </div>
      <p className="small muted row between" style={{ flexWrap: 'nowrap' }}>مفيش دفع دلوقتي. بنأكد مكانك ونبلغك بالسعر. <Icon name="lock" size={17} /></p>
      <form action={holdSeat}><div className="bottom"><Submit className="btn block">أكّد حجز مكانك</Submit></div></form>
    </Phone>
  )
}
