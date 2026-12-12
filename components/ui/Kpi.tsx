import type { ReactNode } from 'react'

export default function Kpi({ label, value, of, foot, small }: {
  label: string
  value: string
  of?: string
  foot?: ReactNode
  small?: boolean
}) {
  return (
    <div className="kpi">
      <div className="lab">{label}</div>
      <div className={small ? 'val !text-[21px]' : 'val'}>
        <span dir="ltr"><bdi>{value}</bdi>{of ? <small> {of}</small> : null}</span>
      </div>
      {foot ? <div className="foot">{foot}</div> : null}
    </div>
  )
}
