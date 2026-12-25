import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Phone } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import Slots from './Slots'

export const metadata: Metadata = { title: 'اختار ميعاد' }
export const dynamic = 'force-dynamic'

export default async function Book({ searchParams }: { searchParams: { error?: string } }) {
  const me = await store.viewer()
  const app = await store.getApplication(me.id)
  if (app?.status !== 'meeting') redirect('/journey')
  const slots = app.meetingTimes.split('\n').map((s) => s.trim()).filter(Boolean)
  return (
    <Phone back="/journey" label="المكالمة" step={4}>
      <h1>اختار ميعاد</h1>
      <p className="lead">٣٠ دقيقة مع مؤسس على Google Meet.</p>
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      {slots.length ? <Slots slots={slots} /> : <p className="note">المواعيد لسه بتتحدد. هتلاقيها هنا.</p>}
    </Phone>
  )
}
