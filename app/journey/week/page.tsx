import { redirect } from 'next/navigation'
import { load } from '../load'

export const dynamic = 'force-dynamic'
export default async function Current() {
  const { st } = await load()
  redirect(`/journey/week/${st.current}`)
}
