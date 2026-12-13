import type { Metadata } from 'next'
import CoachDraft from '@/components/screens/ai/CoachDraft'
import Empty from '@/components/states/Empty'
import { getAiCoach } from '@/lib/api'

export const metadata: Metadata = { title: 'مسودة التصحيح' }

export default async function TrainerAiPage() {
  const view = await getAiCoach()
  if (!view) return <Empty />
  return <CoachDraft view={view} />
}
