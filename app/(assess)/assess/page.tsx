import type { Metadata } from 'next'
import AssessIntro from '@/components/screens/assess/Intro'

export const metadata: Metadata = { title: 'تقييم مجاني لشركتك' }

export default function AssessStartPage() {
  return <AssessIntro />
}
