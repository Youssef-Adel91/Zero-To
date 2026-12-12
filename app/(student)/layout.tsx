import AppShell from '@/components/shell/AppShell'
import { shellViewer } from '@/lib/api/mock/shell'

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="student" viewer={shellViewer('student')}>
      {children}
    </AppShell>
  )
}
