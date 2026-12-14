import type { Metadata } from 'next'
import { common, meta } from '@/lib/i18n'
import Tasks from '@/components/screens/student/Tasks'
import Empty from '@/components/states/Empty'
import { getTasks } from '@/lib/api'
import { optional } from '@/lib/api/optional'

export const metadata: Metadata = { title: meta.titles.studentTasks }

export default async function StudentTasksPage({ searchParams }: { searchParams: { task?: string } }) {
  const { view, reason } = await optional(getTasks(searchParams.task), { not_enrolled: 'not_enrolled' })
  if (reason) return <Empty title={common.notEnrolledTitle} body={common.notEnrolledBody} />
  if (!view) return <Empty />
  return <Tasks view={view} />
}
