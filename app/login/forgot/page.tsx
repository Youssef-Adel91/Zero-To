import type { Metadata } from 'next'
import ForgotForm from '@/components/screens/auth/ForgotForm'
import { meta } from '@/lib/i18n'

export const metadata: Metadata = { title: meta.titles.loginForgot }

/** Screens 07 and 08. */
export default function ForgotPasswordPage() {
  return <ForgotForm />
}
