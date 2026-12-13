import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Assess from '@/components/screens/student/Assess'
import Empty from '@/components/states/Empty'
import { getAssessment } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.studentAssess }

export default async function AssessPage() {
  const view = await getAssessment()
  if (!view) return <Empty />
  return <Assess view={view} />
}
