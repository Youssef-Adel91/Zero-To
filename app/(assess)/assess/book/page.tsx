import type { Metadata } from 'next'
import AssessBooking from '@/components/screens/assess/Booking'
import Empty from '@/components/states/Empty'
import { getAssessmentBooking } from '@/lib/api'

export const metadata: Metadata = { title: 'احجز مقابلة مجانية' }

export default async function AssessBookPage() {
  const view = await getAssessmentBooking()
  if (!view) return <Empty />
  return <AssessBooking view={view} />
}
