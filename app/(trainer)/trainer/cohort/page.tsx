import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Cohort from '@/components/screens/trainer/Cohort'
import Empty from '@/components/states/Empty'
import { getCohort } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.trainerCohort }

export default async function TrainerCohortPage() {
  const view = await getCohort('coh_2026_12')
  if (!view) return <Empty />
  return <Cohort view={view} />
}
