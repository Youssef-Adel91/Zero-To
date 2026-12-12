import { admin as t } from '@/lib/i18n'
import type { AdminAction } from '@/lib/types'

export default function ActionList({ actions }: { actions: AdminAction[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="card-h"><h2>{t.overview.actionsTitle}</h2></div>
      {actions.map((action) => (
        <div key={action.id} className="flex items-center gap-3 px-5 py-[15px] border-b border-linesoft last:border-b-0">
          <div className="w-[26px] h-[26px] flex-none rounded-[8px] bg-amber-wash text-amber flex items-center justify-center text-[12px] font-bold">!</div>
          <div className="flex-1">
            <b className="block text-[12.5px] font-semibold">{action.title}</b>
            <span className="block text-[11px] text-muted mt-[3px]">{action.meta}</span>
          </div>
          <button className="btn btn-ghost h-[34px] px-4 text-[12px]">{action.cta}</button>
        </div>
      ))}
    </div>
  )
}
