import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Settings from '@/components/screens/account/Settings'
import Empty from '@/components/states/Empty'
import { getAccount } from '@/lib/api'
import { authEnabled } from '@/lib/supabase/env'

export const metadata: Metadata = { title: meta.titles.studentSettings }

export default async function Page() {
  const account = await getAccount()
  if (!account) return <Empty />
  return <Settings account={account} canSignOut={authEnabled} />
}
