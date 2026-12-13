import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Submissions from '@/components/screens/student/Submissions'
import Empty from '@/components/states/Empty'
import { getSubmissions } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.studentSubmissions }

export default async function StudentSubmissionsPage() {
  const view = await getSubmissions()
  if (!view) return <Empty />
  return <Submissions view={view} />
}
