import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PASSWORD_RECOVERY_ENABLED } from '@/lib/auth-recovery'
import ForgotForm from '@/components/screens/auth/ForgotForm'
import { meta } from '@/lib/i18n'

/** Redirects to /login while password recovery is off; dynamic so the redirect is a real 307 with Location. */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: meta.titles.loginForgot }

/** Screens 07 and 08. */
export default function ForgotPasswordPage() {
  if (!PASSWORD_RECOVERY_ENABLED) redirect('/login')
  return <ForgotForm />
}
