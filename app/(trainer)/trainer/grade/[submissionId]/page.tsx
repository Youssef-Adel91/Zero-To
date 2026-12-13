import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Grade from '@/components/screens/trainer/Grade'
import Empty from '@/components/states/Empty'
import { getGrade } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.trainerGrade }

export default async function GradePage({ params }: { params: { submissionId: string } }) {
  const view = await getGrade(params.submissionId)
  if (!view) return <Empty />
  return <Grade view={view} />
}
