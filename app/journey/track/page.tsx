import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Chip, Head, Shell } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { load } from '../load'

export const metadata: Metadata = { title: 'المسار المتقدم' }
export const dynamic = 'force-dynamic'

export default async function Track() {
  const { me, v, shell } = await load()
  if (!v?.withUs) redirect('/journey')
  const [number, contract] = await Promise.all([store.getExtra(me.id, 'number'), store.getExtra(me.id, 'contract')])
  return (
    <Shell {...shell} active="project">
      <Head title="المسار المتقدم" chip={<Chip tone="ok">{v.decision}</Chip>} lead="بتبني على القرار اللي اتكتب. متابعة منتظمة، وفرق بتشتغل بالمشروع لما تحتاجها." />
      <section className="card night stack s">
        <p className="small muted">الرقم اللي بنراقبه</p>
        <h2>{number?.number || 'لسه ما اتسجلش'}</h2>
        <p className="muted">الشرط: {String(v.work.content.flip ?? '')}</p>
        <Link href="/journey/community" className="btn signal sm">سجّل رقم الشهر</Link>
      </section>
      <div className="two">
        <section className="card stack s">
          <h3>الفرق</h3>
          <p className="small muted">مش متعاقدين بشكل دايم. بنجيبلهم شغل بالمشروع، وأنت بتوافق على كل عرض.</p>
          <div className="lines">
            {['التقنية', 'التسويق والإعلانات', 'القانون'].map((t) => <div key={t} className="row between"><span>{t}</span><Chip>مفيش عرض لسه</Chip></div>)}
          </div>
        </section>
        <section className="card stack s">
          <h3>المتابعة الجاية</h3>
          <p className="callout muted">{contract ? 'ميعادها بيتحدد مع العقد.' : 'اطلب العقد الأول.'}</p>
          {contract ? null : <Link href="/journey/build" className="btn quiet sm">شوف العرض</Link>}
        </section>
      </div>
    </Shell>
  )
}
