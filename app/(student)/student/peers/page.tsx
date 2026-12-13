import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Peers from '@/components/screens/account/Peers'
import Empty from '@/components/states/Empty'
import { getPeers } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.studentPeers }

export default async function Page() {
  const view = await getPeers()
  if (!view) return <Empty />
  return <Peers view={view} />
}
