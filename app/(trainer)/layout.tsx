import AppShell from '@/components/shell/AppShell'
import { shellViewer } from '@/lib/api/mock/shell'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="trainer" viewer={shellViewer('trainer')}>
      {children}
    </AppShell>
  )
}
