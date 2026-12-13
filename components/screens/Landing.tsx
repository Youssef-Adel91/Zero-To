import Link from 'next/link'
import { Mark } from '@/components/icons'
import RolePicker from './landing/RolePicker'
import Hero from './landing/Hero'
import AssessBand from './landing/AssessBand'
import { Faq, Footer, How, MapSection, RolesSection, Stats, Who } from './landing/Sections'

export default function Landing() {
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 bg-paper/85 backdrop-blur border-b border-line">
        <div className="mx-auto max-w-[1180px] px-5 h-[64px] flex items-center gap-3">
          <Link href="/" className="flex items-center gap-[10px]">
            <Mark size={26} />
            <span className="font-bold text-[16px] tracking-[-.3px] [direction:ltr]">Zero To</span>
          </Link>
          <div className="ms-auto">
            <RolePicker variant="header" />
          </div>
        </div>
      </header>
      <main>
        <Hero />
        <AssessBand />
        <Stats />
        <How />
        <MapSection />
        <Who />
        <RolesSection />
        <Faq />
      </main>
      <Footer />
    </div>
  )
}
