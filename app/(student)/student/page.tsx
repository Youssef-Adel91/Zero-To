import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Dashboard from '@/components/screens/student/Dashboard'
import Empty from '@/components/states/Empty'
import { getDashboard } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.studentHome }

export default async function StudentHomePage() {
  const view = await getDashboard()
  if (!view) return <Empty />
  return <Dashboard view={view} />
}
