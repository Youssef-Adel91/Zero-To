import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { authEnabled } from '@/lib/supabase/env'
import { Phone } from '@/components/zt/ui'
import StartForm from './StartForm'

export const metadata: Metadata = { title: 'احفظ شغلك' }
export const dynamic = 'force-dynamic'

/** G0: the account that keeps the gate work. */
export default async function Start() {
  if (!authEnabled) redirect('/journey/gate')
  const { data } = await supabaseServer().auth.getUser()
  if (data.user) redirect('/journey')
  return (
    <Phone back="/" label="ابدأ">
      <h1>احفظ شغلك</h1>
      <p className="lead">البوابة بتتعمل على مهلك، فمحتاجين حساب عشان ترجع تكمّل.</p>
      <StartForm />
    </Phone>
  )
}
