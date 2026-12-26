import type { Metadata } from 'next'
import { Chip, Head, Shell, ar } from '@/components/zt/ui'
import { WEEKS } from '@/lib/zt/program'
import { load } from '../load'

export const metadata: Metadata = { title: 'الجلسات' }
export const dynamic = 'force-dynamic'

export default async function Sessions() {
  const { st, v, shell } = await load()
  return (
    <Shell {...shell} active={shell.role === 'track' ? 'follow' : 'sessions'}>
      <Head title={shell.role === 'track' ? 'المتابعة' : 'الجلسات'} lead="جلسة كل أسبوع، ١٥٠ دقيقة. الميعاد واللينك بيوصلوك من المدرب." />
      {v?.withUs ? <p className="card tint">متابعة المسار المتقدم: ميعادها بيتحدد مع العقد.</p> : null}
      {WEEKS.map((w) => (
        <section key={w.n} className="card stack s">
          <div className="row between"><h3>الأسبوع {ar(w.n)}: {w.question}</h3>{w.n < st.current || v ? <Chip tone="ok">خلصت</Chip> : w.n === st.current ? <Chip tone="warn">دلوقتي</Chip> : <Chip>جاية</Chip>}</div>
          <p className="callout muted">{w.session}</p>
        </section>
      ))}
    </Shell>
  )
}
