import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import AssessResult from '@/components/screens/assess/Result'
import Empty from '@/components/states/Empty'
import { getAssessmentResult } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.assessResult }

export default async function AssessResultPage() {
  const view = await getAssessmentResult()
  if (!view) return <Empty />
  return <AssessResult view={view} />
}
