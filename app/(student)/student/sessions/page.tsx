import type { Metadata } from 'next'
import Sessions from '@/components/screens/student/Sessions'
import Empty from '@/components/states/Empty'
import { getSessions } from '@/lib/api'

export const metadata: Metadata = { title: 'الجلسات' }

export default async function StudentSessionsPage() {
  const view = await getSessions()
  if (!view) return <Empty />
  return <Sessions view={view} />
}
