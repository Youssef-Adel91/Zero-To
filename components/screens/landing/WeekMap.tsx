import { dir, landing as t } from '@/lib/i18n'

const W = 1060
const H = 230
const N = 12
const STEP = (W - 68) / (N - 1)

const points = Array.from({ length: N }, (_, index) => ({
  x: dir === 'rtl' ? W - 34 - index * STEP : 34 + index * STEP,
  y: 140 - Math.sin((index / (N - 1)) * Math.PI * 1.45) * 58,
  week: index + 1,
}))

const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')

export default function WeekMap() {
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11.5px] text-paper/70">
        <span className="flex items-center gap-2"><i className="w-[7px] h-[7px] rounded-full bg-paper/40" />{t.map.task}</span>
        <span className="flex items-center gap-2"><i className="w-[9px] h-[9px] rounded-full border-[1.5px] border-paper" />{t.map.submit}</span>
        <span className="flex items-center gap-2"><i className="w-[11px] h-[11px] rounded-full bg-lime" />{t.map.review}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-4" role="img" aria-label={t.map.title}>
        <path d={line} fill="none" stroke="currentColor" strokeWidth="2" className="text-lime opacity-70" />
        {points.map((point) => {
          const isReview = point.week % 3 === 0
          return (
            <g key={point.week}>
              <circle cx={point.x} cy={point.y} r={isReview ? 12 : 8} className={isReview ? 'fill-lime' : 'fill-paper'} stroke="currentColor" strokeWidth={isReview ? 0 : 2} />
              <text x={point.x} y={point.y + 30} textAnchor="middle" className="fill-paper/45 text-[11px] font-semibold">
                {point.week}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="text-[11.5px] text-paper/50 mt-6">{t.map.foot}</p>
    </div>
  )
}
