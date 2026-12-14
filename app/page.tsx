import type { Metadata } from 'next'
import Landing from '@/components/screens/Landing'
import { landing } from '@/lib/i18n'
import './landing.css'

export const metadata: Metadata = { title: { absolute: landing.meta.title }, description: landing.meta.description }

// The reference build loads its two faces, with these weights, from Google Fonts.
// The app's self-hosted copies stop at 700, and the headings use 800.
const FONTS =
  'https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@500;700;800&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap'

export default function Home() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font -- landing-only fonts, as in the reference */}
      <link rel="stylesheet" href={FONTS} />
      <Landing />
    </>
  )
}
