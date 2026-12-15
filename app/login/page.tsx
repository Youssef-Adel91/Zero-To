import type { Metadata } from 'next'
import SignInForm from '@/components/screens/auth/SignInForm'
import SignUpForm from '@/components/screens/auth/SignUpForm'
import { meta } from '@/lib/i18n'

export const metadata: Metadata = { title: meta.titles.login }

/** /login is sign in (01, 03, 05); /login?mode=signup is sign up (02, 04, 06). */
export default function LoginPage({ searchParams }: { searchParams: { next?: string; mode?: string } }) {
  const next = searchParams.next ?? ''
  return searchParams.mode === 'signup' ? <SignUpForm key="signup" next={next} /> : <SignInForm key="signin" next={next} />
}
