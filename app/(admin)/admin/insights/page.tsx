import type { Metadata } from 'next'
import AdminInsights from '@/components/screens/ai/AdminInsights'
import Empty from '@/components/states/Empty'
import { getAiAdmin } from '@/lib/api'

export const metadata: Metadata = { title: 'رؤى الأسبوع' }

export default async function AdminInsightsPage() {
  const view = await getAiAdmin()
  if (!view) return <Empty />
  return <AdminInsights view={view} />
}
