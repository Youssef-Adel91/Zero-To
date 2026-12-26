import type { Metadata } from 'next'
import Link from 'next/link'
import { Icon } from '@/components/zt/icons'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import { WEEKS } from '@/lib/zt/program'
import { finalKey } from '@/lib/zt/state'
import { load } from '../load'

export const metadata: Metadata = { title: 'المذكرات' }
export const dynamic = 'force-dynamic'

export default async function Memos() {
  const { st, shell } = await load()
  return (
    <Shell {...shell} active="memos">
      <Head title="المذكرات" lead="صفحة كل أسبوع، وفي الآخر قرار مكتوب بالدليل." />
      <div className="card lines">
        {WEEKS.map((w) => {
          const s = st.by.get(finalKey(w.n))?.status
          return (
            <Link key={w.n} href={`/journey/memos/${w.n}`} className="row between">
              <span className="grow">{w.n === 4 ? 'المذكرة النهائية' : `مذكرة الأسبوع ${ar(w.n)}: ${w.question}`}</span>
              {s === 'passed' ? <Chip tone="ok">اتراجعت</Chip> : s === 'submitted' ? <Chip>عند المدرب</Chip> : s === 'returned' ? <Chip tone="warn">رجعتلك</Chip> : <Chip>لسه</Chip>}
              <Icon name="chevron" size={16} />
            </Link>
          )
        })}
      </div>
    </Shell>
  )
}
