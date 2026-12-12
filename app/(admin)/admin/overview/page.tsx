import type { Metadata } from 'next'
import Overview from '@/components/screens/admin/Overview'
import Empty from '@/components/states/Empty'
import { getOverview } from '@/lib/api'

export const metadata: Metadata = { title: 'نظرة عامة' }

export default async function AdminOverviewPage() {
  const view = await getOverview()
  if (!view) return <Empty />
  return <Overview view={view} />
}
