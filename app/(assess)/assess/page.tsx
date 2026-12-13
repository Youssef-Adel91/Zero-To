import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import AssessIntro from '@/components/screens/assess/Intro'

export const metadata: Metadata = { title: meta.titles.assess }

export default function AssessStartPage() {
  return <AssessIntro />
}
