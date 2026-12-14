import type { JSX } from 'react'

const PATHS: Record<string, JSX.Element> = {
  home: <path d="M4 10.5 12 4l8 6.5V20H4z" />,
  task: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 10h8M8 14h5" /></>,
  cal: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>,
  up: <><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" /><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" /></>,
  chart: <path d="M4 19V9m5 10V5m5 14v-7m5 7V8" />,
  people: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6S14 16 14.6 19" /><path d="M16 11a2.6 2.6 0 1 0 0-5.2M17.5 19c-.2-1.7-.8-3-1.8-3.9 2.6-.3 4.5 1.3 5 3.9" /></>,
  gear: <><circle cx="12" cy="12" r="3.2" /><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" /></>,
  bell: <><path d="M18 9a6 6 0 1 0-12 0c0 4-1.5 5.5-1.5 5.5h15S18 13 18 9z" /><path d="M10 18a2.2 2.2 0 0 0 4 0" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  arrow: <path d="M19 12H5m0 0 6-6m-6 6 6 6" />,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  money: <><rect x="3" y="6" width="18" height="12" rx="3" /><path d="M3 10h18M7 14h4" /></>,
  spark: <><path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21" /><circle cx="12" cy="12" r="3.4" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  book: <><path d="M3.5 6.5c3-1.2 5.7-1 8.5.8 2.8-1.8 5.5-2 8.5-.8V19c-3-1.2-5.7-1-8.5.8-2.8-1.8-5.5-2-8.5-.8z" /><path d="M12 7.3v12.5" /></>,
  review: <><path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z" /><path d="m8.5 10.5 2.3 2.3 4.7-4.6" /></>,
  ops: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.6" /><path d="M17 14v6M14 17h6" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" /></>,
}

export interface IconProps {
  name: keyof typeof PATHS | string
  size?: number
  className?: string
}

export default function Icon({ name, size = 18, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {PATHS[name]}
    </svg>
  )
}

export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden>
      <circle cx="50" cy="52" r="32" className="stroke-teal" strokeWidth="15" />
      <path d="M28 76 L74 26" className="stroke-lime" strokeWidth="13" strokeLinecap="square" />
      <circle cx="76" cy="24" r="9" className="fill-lime" />
    </svg>
  )
}
