import type { Metadata } from 'next'
import Submissions from '@/components/screens/student/Submissions'
import Empty from '@/components/states/Empty'
import { getSubmissions } from '@/lib/api'

export const metadata: Metadata = { title: 'تسليماتي' }

export default async function StudentSubmissionsPage() {
  const view = await getSubmissions()
  if (!view) return <Empty />
  return <Submissions view={view} />
}
