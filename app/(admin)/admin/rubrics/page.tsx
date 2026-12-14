import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Rubrics from '@/components/screens/admin/Rubrics'
import Empty from '@/components/states/Empty'
import { getAdminMaterial, getAdminRubrics, getGradingRuns } from '@/lib/api'

export const metadata: Metadata = { title: meta.titles.adminRubrics }

export default async function AdminRubricsPage({ searchParams }: { searchParams: { track?: string } }) {
  const view = await getAdminRubrics()
  if (!view.tracks.length) return <Empty />
  const trackId = view.tracks.find((item) => item.id === searchParams.track)?.id ?? view.tracks[0].id
  const [material, runs] = await Promise.all([getAdminMaterial(trackId), getGradingRuns()])
  return <Rubrics view={view} trackId={trackId} material={material} runs={runs} />
}
