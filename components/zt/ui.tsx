import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon, Logo, type IconName } from './icons'
import { signOutAction } from '@/app/auth-actions'
import '@/app/zt.css'

export const ar = (n: number) => n.toLocaleString('ar-EG')

const point = (deg: number, r: number) => `${(80 + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(80 - r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`
const arc = (i: number) => `M${point(i * 90 + 1, 80)}A80 80 0 0 1 ${point(i * 90 + 89, 80)}L${point(i * 90 + 89, 59.2)}A59.2 59.2 0 0 0 ${point(i * 90 + 1, 59.2)}Z`

/** The journey ring: a quarter per finished week, the mint dot marks where you are. */
export function Ring({ size = 120, done = 0, onDark = false, children }: { size?: number; done?: number; onDark?: boolean; children?: ReactNode }) {
  const [x, y] = point(done * 90, 69.6).split(' ')
  return (
    <div className="ringwrap" style={{ width: size, height: size }}>
      <svg viewBox="-12 -12 184 184" width={size * 1.15} height={size * 1.15} aria-hidden="true" style={{ overflow: 'visible' }}>
        {[0, 1, 2, 3].map((i) => <path key={i} d={arc(i)} fill={onDark ? '#fbf6f1' : 'var(--ring)'} opacity={i < done ? 1 : 0.11} />)}
        <circle cx={x} cy={y} r={11} fill="#5af2d2" style={{ filter: 'drop-shadow(0 0 7px #5af2d299)' }} />
      </svg>
      {children ? <div>{children}</div> : null}
    </div>
  )
}

export const Chip = ({ tone, children }: { tone?: 'ok' | 'warn' | 'bad'; children: ReactNode }) => <span className={`chip ${tone ?? ''}`}>{children}</span>

/** One gate screen: back, "step n of 4", the four bars, then the content. */
export function Phone({ back, label, step, night, children }: { back?: string; label?: string; step?: number; night?: boolean; children: ReactNode }) {
  return (
    <div className={`zt screen ${night ? 'night' : ''}`} dir="rtl" lang="ar">
      <main className="phone">
        {back || label ? (
          <div className="top">
            {back ? <Link href={back} className="iconbtn" aria-label="رجوع"><Icon name="back" size={22} /></Link> : <span />}
            <span className="small muted">{label}</span>
          </div>
        ) : null}
        {step ? <div className="steps" aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} className={n <= step ? 'on' : ''} />)}</div> : null}
        {children}
      </main>
    </div>
  )
}

export type NavKey = 'home' | 'tasks' | 'sessions' | 'memos' | 'coach' | 'queue' | 'people' | 'finals' | 'settings' | 'gate' | 'cohorts' | 'trainers' | 'content' | 'project' | 'follow' | 'teams' | 'community'
type Item = [NavKey, IconName, string, string, string?]

const NAV: Record<'student' | 'track' | 'coach' | 'admin', Item[]> = {
  student: [['home', 'home', 'الرئيسية', '/journey'], ['tasks', 'tasks', 'مهام الأسبوع', '/journey/week', 'المهام'], ['sessions', 'calendar', 'الجلسات', '/journey/sessions'], ['memos', 'memo', 'المذكرات', '/journey/memos'], ['coach', 'spark', 'المساعد', '/journey/coach']],
  track: [['project', 'home', 'المشروع', '/journey/track'], ['follow', 'calendar', 'المتابعة', '/journey/sessions'], ['teams', 'users', 'الفرق', '/journey/build'], ['community', 'chat', 'المجتمع', '/journey/community'], ['memos', 'memo', 'المذكرات', '/journey/memos']],
  coach: [['queue', 'tasks', 'طابور المراجعة', '/coach'], ['people', 'users', 'المشاركين', '/coach/people'], ['sessions', 'calendar', 'الجلسات', '/coach/sessions'], ['finals', 'memo', 'المذكرات النهائية', '/coach?only=final'], ['settings', 'settings', 'الإعدادات', '/trainer']],
  admin: [['gate', 'lock', 'طلبات البوابة', '/founders'], ['cohorts', 'users', 'الدفعات', '/founders/cohort'], ['trainers', 'calendar', 'المدربين', '/coach'], ['content', 'memo', 'المحتوى', '/admin/rubrics'], ['settings', 'settings', 'الإعدادات', '/admin']],
}

/** Sidebar on desktop, tab bar on phones. */
export function Shell({ role = 'student', active, name, sub, children }: { role?: keyof typeof NAV; active: NavKey; name: string; sub: string; children: ReactNode }) {
  const items = NAV[role]
  return (
    <div className="zt" dir="rtl" lang="ar">
      <div className="shell">
        <aside className="side">
          <Link href={items[0][3]} className="logo"><Logo width={118} /></Link>
          {items.map(([key, icon, label, href]) => (
            <Link key={key} href={href} className="item" aria-current={key === active ? 'page' : undefined}><Icon name={icon} />{label}</Link>
          ))}
          <div className="me">
            <span className="avatar" />
            <div className="grow">
              <div style={{ fontSize: 14, fontWeight: 600 }}>{name}</div>
              <div className="small muted">{sub}</div>
              <form action={signOutAction}><button type="submit">خروج</button></form>
            </div>
          </div>
        </aside>
        <main className="main"><div className="page">{children}</div></main>
      </div>
      <nav className="tabbar">
        {items.map(([key, icon, label, href, short]) => (
          <Link key={key} href={href} aria-current={key === active ? 'page' : undefined}><Icon name={icon} />{short ?? label}</Link>
        ))}
      </nav>
    </div>
  )
}

export function Head({ eyebrow, title, chip, lead, crumb }: { eyebrow?: string; title: ReactNode; chip?: ReactNode; lead?: ReactNode; crumb?: [string, string] }) {
  return (
    <header className="stack s">
      {crumb ? <Link href={crumb[0]} className="crumb">{crumb[1]} <Icon name="back" size={15} /></Link> : null}
      {eyebrow ? <p className="small muted">{eyebrow}</p> : null}
      <div className="row"><h1>{title}</h1>{chip}</div>
      {lead ? <p className="lead">{lead}</p> : null}
    </header>
  )
}

export const Checks = ({ items, quiet }: { items: ReactNode[]; quiet?: boolean }) => (
  <ul className={`checks ${quiet ? 'quiet' : ''}`}>{items.map((t, i) => <li key={i}><span>{t}</span><Icon name="check" size={17} /></li>)}</ul>
)
