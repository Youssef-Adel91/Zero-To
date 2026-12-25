import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/zt/icons'
import { Checks, Phone } from '@/components/zt/ui'
import { Submit } from '@/components/zt/client'
import * as store from '@/lib/zt/store'
import { enterProgram } from '../actions'

export const metadata: Metadata = { title: 'أهلاً بيك' }
export const dynamic = 'force-dynamic'

export default async function Welcome() {
  const me = await store.viewer()
  const app = await store.getApplication(me.id)
  if (app?.status !== 'enrolled') redirect('/journey')
  return (
    <Phone label="مكانك اتحجز">
      <h1>أهلاً بيك في الدفعة</h1>
      <div className="card stack">
        <h3>قبل أول جلسة</h3>
        <Checks quiet items={['اقرا دليل مقابلة الاكتشاف وسلّم الالتزام', 'جهّز دفتر المحادثات بتاعك', 'الجلسة ١٥٠ دقيقة، ومعاك شريك مراجعة']} />
      </div>
      <div className="card stack s">
        <h3>اعرف من أول يوم</h3>
        <p className="callout muted">الأربع أسابيع بتخلص بقرار: ابني معانا، أو ابني لوحدك، أو وقّف. مسار «ابني معانا» بعقد منفصل وبنسبة، وعدد اللي طلعلهم «وقّف» في كل دفعة بيتعلن.</p>
      </div>
      <form action={enterProgram}><div className="bottom"><Submit className="btn block">ادخل على الأسبوع ١ <Icon name="forward" size={18} /></Submit></div></form>
    </Phone>
  )
}
