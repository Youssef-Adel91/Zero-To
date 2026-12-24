import Link from 'next/link'
import type { ReactNode } from 'react'
import '@/app/zt.css'

const ARCS = [
  'M50 2A48 48 0 0 1 98 50H79A29 29 0 0 0 50 21Z',
  'M98 50A48 48 0 0 1 50 98V79A29 29 0 0 0 79 50Z',
  'M50 98A48 48 0 0 1 2 50H21A29 29 0 0 0 50 79Z',
  'M2 50A48 48 0 0 1 50 2V21A29 29 0 0 0 21 50Z',
]

/** The logo ring as the journey meter: one quarter per week, the mint dot marks where you are. */
export function Ring({ size = 32, done = 4, dot = 0, onDark = false }: { size?: number; done?: number; dot?: number; onDark?: boolean }) {
  const ink = onDark ? '#fbf6f1' : 'var(--primary)'
  const angle = (Math.min(dot, 4) / 4) * 2 * Math.PI - Math.PI / 4
  return (
    <svg viewBox="-12 -12 124 124" width={size} height={size} aria-hidden="true" style={{ flex: 'none' }}>
      {ARCS.map((d, i) => <path key={i} d={d} fill={ink} opacity={i < done ? 1 : 0.14} />)}
      <circle cx={50 + 46 * Math.sin(angle + Math.PI / 2)} cy={50 - 46 * Math.cos(angle + Math.PI / 2)} r={13} fill="#5af2d2" />
    </svg>
  )
}

export function Page({ children, links, narrow }: { children: ReactNode; links?: [string, string][]; narrow?: boolean }) {
  const wrap = narrow ? 'wrap narrow' : 'wrap'
  return (
    <div className="zt" dir="rtl" lang="ar">
      <header className="wrap top">
        <Link href="/" className="brand"><Ring size={32} done={1} /> زيرو تو</Link>
        <nav className="nav">
          {(links ?? [['/journey', 'رحلتي']]).map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
      </header>
      <main className={wrap}>{children}</main>
      <footer className="wrap foot">زيرو تو من VentureSmith. المساعد الآلي ممكن يغلط، والقرار للمدرب ولك.</footer>
    </div>
  )
}

export const Tag = ({ tone, children }: { tone?: 'ok' | 'warn' | 'bad'; children: ReactNode }) => <span className={`tag ${tone ?? ''}`}>{children}</span>
