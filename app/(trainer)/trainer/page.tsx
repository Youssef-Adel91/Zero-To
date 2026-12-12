import type { Metadata } from 'next'
import Queue from '@/components/screens/trainer/Queue'
import Empty from '@/components/states/Empty'
import { getQueue } from '@/lib/api'

export const metadata: Metadata = { title: 'طابور المراجعة' }

export default async function TrainerQueuePage() {
  const view = await getQueue()
  if (!view) return <Empty />
  return <Queue view={view} />
}
