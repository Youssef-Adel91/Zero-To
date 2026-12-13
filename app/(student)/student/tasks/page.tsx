import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Tasks from '@/components/screens/student/Tasks'
import Empty from '@/components/states/Empty'
import { getTasks } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.studentTasks }

export default async function StudentTasksPage() {
  const view = await getTasks()
  if (!view) return <Empty />
  return <Tasks view={view} />
}
