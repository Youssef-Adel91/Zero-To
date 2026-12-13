import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Reports from '@/components/screens/account/Reports'
import Empty from '@/components/states/Empty'
import { getDashboard, getSubmissions } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.studentReports }

export default async function Page() {
  const [home, submissions] = await Promise.all([getDashboard(), getSubmissions()])
  if (!home || !submissions) return <Empty />
  return <Reports home={home} submissions={submissions} />
}
