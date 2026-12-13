import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import AdminInsights from '@/components/screens/ai/AdminInsights'
import Empty from '@/components/states/Empty'
import { getAiAdmin } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.adminInsights }

export default async function AdminInsightsPage() {
  const view = await getAiAdmin()
  if (!view) return <Empty />
  return <AdminInsights view={view} />
}
