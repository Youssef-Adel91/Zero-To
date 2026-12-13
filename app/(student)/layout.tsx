import AppShell from '@/components/shell/AppShell'
import { getShell } from '@/lib/api'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getShell('student')
  return (
    <AppShell role="student" viewer={viewer}>
      {children}
    </AppShell>
  )
}
