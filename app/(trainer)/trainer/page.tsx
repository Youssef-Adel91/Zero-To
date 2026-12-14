import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Queue from '@/components/screens/trainer/Queue'
import Empty from '@/components/states/Empty'
import { getQueue } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.trainerQueue }

export default async function TrainerQueuePage({ searchParams }: { searchParams: { notice?: string } }) {
  const view = await getQueue()
  if (!view) return <Empty />
  return <Queue view={view} notice={searchParams.notice} />
}
