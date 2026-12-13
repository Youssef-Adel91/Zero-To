import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Overview from '@/components/screens/admin/Overview'
import Empty from '@/components/states/Empty'
import { getOverview } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.adminOverview }

export default async function AdminOverviewPage() {
  const view = await getOverview()
  if (!view) return <Empty />
  return <Overview view={view} />
}
