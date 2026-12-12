import type { Metadata } from 'next'
import Landing from '@/components/screens/Landing'
import { landing } from '@/lib/i18n'

export const metadata: Metadata = { title: `${landing.hero.title1} ${landing.hero.title2}`, description: landing.hero.lead }

export default function Home() {
  return <Landing />
}
