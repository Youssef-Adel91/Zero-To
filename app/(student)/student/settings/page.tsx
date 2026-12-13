import type { Metadata } from 'next'
import { meta } from '@/lib/i18n'
import Placeholder from '@/components/Placeholder'

export const metadata: Metadata = { title: meta.titles.studentSettings }

export default function Page() {
  return <Placeholder title={meta.titles.studentSettings} />
}
