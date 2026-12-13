import AppShell from '@/components/shell/AppShell'
import { getShell } from '@/lib/api'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getShell('admin')
  return (
    <AppShell role="admin" viewer={viewer}>
      {children}
    </AppShell>
  )
}
