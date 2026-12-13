import type { Metadata } from 'next'
import AssessResult from '@/components/screens/assess/Result'
import Empty from '@/components/states/Empty'
import { getAssessmentResult } from '@/lib/api'

export const metadata: Metadata = { title: 'نتيجة التقييم' }

export default async function AssessResultPage() {
  const view = await getAssessmentResult()
  if (!view) return <Empty />
  return <AssessResult view={view} />
}
