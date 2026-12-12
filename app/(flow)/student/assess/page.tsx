import type { Metadata } from 'next'
import Assess from '@/components/screens/student/Assess'
import Empty from '@/components/states/Empty'
import { getAssessment } from '@/lib/api'

export const metadata: Metadata = { title: 'تشخيص البداية' }

export default async function AssessPage() {
  const view = await getAssessment()
  if (!view) return <Empty />
  return <Assess view={view} />
}
