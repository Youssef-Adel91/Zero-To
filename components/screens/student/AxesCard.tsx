import { dayMonth, score } from '@/lib/format'
import { dashboard as d } from '@/lib/i18n'
import type { HomeView } from '@/lib/types'

export default function AxesCard({ axes, reviewedAt }: { axes: HomeView['axes']; reviewedAt: string | null }) {
  return (
    <div className="card">
      <div className="card-h"><h2>{d.axes.title}</h2><span className="more">{reviewedAt ? dayMonth(reviewedAt) : ''}</span></div>
      <div className="px-[18px] pb-[18px] pt-2">
        <div className="flex flex-col gap-[11px]">
          {axes.map((axis) => (
            <div key={axis.id} className="flex items-center gap-[10px] text-[12px]">
              <span className="w-[86px] shrink-0 text-muted">{axis.name}</span>
              <div className="bar"><i style={{ width: `${axis.score * 10}%` }} /></div>
              <span className="w-[26px] shrink-0 font-bold"><bdi>{score(axis.score)}</bdi></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
