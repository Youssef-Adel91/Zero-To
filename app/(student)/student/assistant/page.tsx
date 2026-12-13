import type { Metadata } from 'next'
import StudentAssistant from '@/components/screens/ai/StudentAssistant'
import Empty from '@/components/states/Empty'
import { getAiStudent } from '@/lib/api'

export const metadata: Metadata = { title: 'مساعد المهمة' }

export default async function StudentAssistantPage() {
  const view = await getAiStudent()
  if (!view) return <Empty />
  return <StudentAssistant view={view} />
}
