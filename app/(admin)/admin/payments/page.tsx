import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Payments from '@/components/screens/admin/Payments'
import Empty from '@/components/states/Empty'
import { getPayments } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.adminPayments }

export default async function AdminPaymentsPage() {
  const view = await getPayments()
  if (!view) return <Empty />
  return <Payments view={view} />
}
