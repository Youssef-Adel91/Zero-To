import type { Metadata } from 'next'
import { common, meta } from '@/lib/i18n'
import Cohort from '@/components/screens/trainer/Cohort'
import Empty from '@/components/states/Empty'
import { getCohort } from '@/lib/api'
import { optional } from '@/lib/api/optional'

export const metadata: Metadata = { title: meta.titles.trainerCohort }

export default async function TrainerCohortPage() {
  const { view, reason } = await optional(getCohort('coh_2026_12'), { forbidden: 'no_cohort', cohort_not_found: 'no_cohort' })
  if (reason) return <Empty title={common.noCohortTitle} body={common.noCohortBody} />
  if (!view) return <Empty />
  return <Cohort view={view} />
}
