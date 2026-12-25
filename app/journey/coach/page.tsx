import type { Metadata } from 'next'
import Link from 'next/link'
import { Head, Shell } from '@/components/zt/ui'
import * as store from '@/lib/zt/store'
import { weekTasks } from '@/lib/zt/program'
import Assistant from '../Assistant'
import { load } from '../load'

export const metadata: Metadata = { title: 'المساعد' }
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function CoachScreen({ searchParams }: { searchParams: { error?: string } }) {
  const { me, st, shell } = await load()
  const task = st.next(st.current) ?? weekTasks(st.current).at(-1)!
  const thread = await store.listMessages(me.id, task.key)
  return (
    <Shell {...shell} active="coach">
      <Head title="المساعد" lead={<>بتسأل عن: <Link href={`/journey/task/${task.key}`} className="teal">{task.title}</Link></>} />
      {searchParams.error ? <p className="note bad" role="alert">{searchParams.error}</p> : null}
      <Assistant task={task} thread={thread} from="coach" />
    </Shell>
  )
}
