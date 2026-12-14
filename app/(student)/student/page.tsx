import type { Metadata } from 'next'
import { common, meta } from '@/lib/i18n'
import Dashboard from '@/components/screens/student/Dashboard'
import Empty from '@/components/states/Empty'
import { getDashboard } from '@/lib/api'
import { optional } from '@/lib/api/optional'

export const metadata: Metadata = { title: meta.titles.studentHome }

export default async function StudentHomePage() {
  const { view, reason } = await optional(getDashboard(), { not_enrolled: 'not_enrolled' })
  if (reason) return <Empty title={common.notEnrolledTitle} body={common.notEnrolledBody} />
  if (!view) return <Empty />
  return <Dashboard view={view} />
}
