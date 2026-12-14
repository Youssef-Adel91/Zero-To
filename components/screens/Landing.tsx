import Header from './landing/Header'
import Hero from './landing/Hero'
import AssessBand from './landing/AssessBand'
import { Faq, Footer, How, RolesSection, Stats, Who } from './landing/Sections'

export default function Landing() {
  return (
    <div className="min-h-screen bg-paper">
      <Header />
      <main>
        <Hero />
        <AssessBand />
        <Stats />
        <How />
        <Who />
        <RolesSection />
        <Faq />
      </main>
      <Footer />
    </div>
  )
}
