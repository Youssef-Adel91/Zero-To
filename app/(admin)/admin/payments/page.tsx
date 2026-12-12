import type { Metadata } from 'next'
import Payments from '@/components/screens/admin/Payments'
import Empty from '@/components/states/Empty'
import { getPayments } from '@/lib/api'

export const metadata: Metadata = { title: 'المدفوعات' }

export default async function AdminPaymentsPage() {
  const view = await getPayments()
  if (!view) return <Empty />
  return <Payments view={view} />
}
