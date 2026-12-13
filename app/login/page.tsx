import type { Metadata } from 'next'
import LoginForm from '@/components/screens/auth/LoginForm'
import { meta } from '@/lib/i18n'

export const metadata: Metadata = { title: meta.titles.login }

export default function LoginPage({ searchParams }: { searchParams: { next?: string; mode?: string } }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10 bg-paper">
      <LoginForm next={searchParams.next ?? ''} signup={searchParams.mode === 'signup'} />
    </main>
  )
}
