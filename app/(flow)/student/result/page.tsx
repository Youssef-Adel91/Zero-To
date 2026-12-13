import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Result from '@/components/screens/student/Result'
import Empty from '@/components/states/Empty'
import { getAssessment } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.studentResult }

export default async function ResultPage() {
  const view = await getAssessment()
  if (!view) return <Empty />
  return <Result view={view} firstDueAt={view.firstWeek.dueAt} firstWeekTasks={view.firstWeek.tasks} />
}
