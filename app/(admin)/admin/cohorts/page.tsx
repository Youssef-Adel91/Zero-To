import type { Metadata } from 'next'
import Cohorts from '@/components/screens/admin/Cohorts'
import Empty from '@/components/states/Empty'
import { getCohorts } from '@/lib/api'

export const metadata: Metadata = { title: 'الدفعات' }

export default async function AdminCohortsPage() {
  const rows = await getCohorts()
  if (!rows) return <Empty />
  return <Cohorts rows={rows} />
}
