import type { Metadata } from 'next'
import Grade from '@/components/screens/trainer/Grade'
import Empty from '@/components/states/Empty'
import { getGrade } from '@/lib/api'

export const metadata: Metadata = { title: 'تصحيح تسليم' }

export default async function GradePage({ params }: { params: { submissionId: string } }) {
  const view = await getGrade(params.submissionId)
  if (!view) return <Empty />
  return <Grade view={view} />
}
