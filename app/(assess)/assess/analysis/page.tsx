import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import AssessAnalysis from '@/components/screens/assess/Analysis'
import Empty from '@/components/states/Empty'
import { getAssessmentAnalysis } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.assessAnalysis }

export default async function AssessAnalysisPage() {
  const view = await getAssessmentAnalysis()
  if (!view) return <Empty />
  return <AssessAnalysis view={view} />
}
