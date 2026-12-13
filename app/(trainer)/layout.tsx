import AppShell from '@/components/shell/AppShell'
import { getShell } from '@/lib/api'

export default async function TrainerLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getShell('trainer')
  return (
    <AppShell role="trainer" viewer={viewer}>
      {children}
    </AppShell>
  )
}
