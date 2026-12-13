import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import AssessBooking from '@/components/screens/assess/Booking'
import Empty from '@/components/states/Empty'
import { getAssessmentBooking } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.assessBook }

export default async function AssessBookPage({ searchParams }: { searchParams: { day?: string } }) {
  const view = await getAssessmentBooking(searchParams.day)
  if (!view) return <Empty />
  const day = view.days.find((item) => item.selected)?.id ?? ''
  // A new day resets the picked time.
  return <AssessBooking key={day} view={view} />
}
