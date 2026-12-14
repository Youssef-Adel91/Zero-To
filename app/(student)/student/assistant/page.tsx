import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import StudentAssistant from '@/components/screens/ai/StudentAssistant'
import Empty from '@/components/states/Empty'
import { getAiStudent } from '@/lib/api'
import { graderConfigured } from '@/lib/grading/server'

export const metadata: Metadata = { title: meta.titles.studentAssistant }

export default async function StudentAssistantPage() {
  const view = await getAiStudent()
  if (!view) return <Empty />
  return <StudentAssistant view={view} feedbackEnabled={graderConfigured()} />
}
