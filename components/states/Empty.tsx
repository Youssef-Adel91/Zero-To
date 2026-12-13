import { common } from '@/lib/i18n'

export default function Empty() {
  return (
    <div className="card p-10 text-center max-w-560">
      <h2 className="text-15 font-bold">{common.emptyTitle}</h2>
      <p className="text-12.5 text-muted mt-2 leading-1.8">{common.emptyBody}</p>
    </div>
  )
}
