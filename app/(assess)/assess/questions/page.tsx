import type { Metadata } from 'next'
import AssessQuestion from '@/components/screens/assess/Question'
import Empty from '@/components/states/Empty'
import { getAssessmentQuestion } from '@/lib/api'

export const metadata: Metadata = { title: 'أسئلة على مقاسك' }

export default async function AssessQuestionsPage() {
  const view = await getAssessmentQuestion()
  if (!view) return <Empty />
  return <AssessQuestion view={view} />
}
