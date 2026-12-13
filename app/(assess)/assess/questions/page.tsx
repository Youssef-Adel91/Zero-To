import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import AssessQuestion from '@/components/screens/assess/Question'
import Empty from '@/components/states/Empty'
import { getAssessmentQuestion } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.assessQuestions }

export default async function AssessQuestionsPage() {
  const view = await getAssessmentQuestion()
  if (!view) return <Empty />
  // Keyed by question so the answer box starts empty on every question.
  return <AssessQuestion key={view.id} view={view} />
}
