import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Grade from '@/components/screens/trainer/Grade'
import Empty from '@/components/states/Empty'
import { getGrade } from '@/lib/api'
import { graderConfigured } from '@/lib/grading/model'

export const metadata: Metadata = { title: meta.titles.trainerGrade }

export default async function GradePage({ params, searchParams }: { params: { submissionId: string }; searchParams: { error?: string; ai?: string } }) {
  const view = await getGrade(params.submissionId)
  if (!view) return <Empty />
  return <Grade view={view} error={searchParams.error} aiEnabled={graderConfigured()} aiNotice={searchParams.ai} />
}
