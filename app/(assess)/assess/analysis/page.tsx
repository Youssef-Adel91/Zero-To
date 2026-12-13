import type { Metadata } from 'next'
import AssessAnalysis from '@/components/screens/assess/Analysis'
import Empty from '@/components/states/Empty'
import { getAssessmentAnalysis } from '@/lib/api'

export const metadata: Metadata = { title: 'بقرأ اللي بعتّه' }

export default async function AssessAnalysisPage() {
  const view = await getAssessmentAnalysis()
  if (!view) return <Empty />
  return <AssessAnalysis view={view} />
}
