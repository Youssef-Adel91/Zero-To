import Link from 'next/link'
import { admin as t } from '@/lib/i18n'
import type { AdminAction } from '@/lib/types'

/** Where each kind of action is handled. */
function hrefFor(id: string): string {
  if (id === 'overdue_invoices') return '/admin/payments'
  if (id.startsWith('session_')) return '/admin/cohorts#assign-trainer'
  return '/admin/cohorts'
}

export default function ActionList({ actions }: { actions: AdminAction[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="card-h"><h2>{t.overview.actionsTitle}</h2></div>
      {actions.map((action) => (
        <div key={action.id} className="flex items-center gap-3 px-5 py-3.75 border-b border-linesoft last:border-b-0">
          <div className="w-6.5 h-6.5 flex-none rounded-8 bg-amber-wash text-amber flex items-center justify-center text-12 font-bold">!</div>
          <div className="flex-1">
            <b className="block text-12.5 font-semibold">{action.title}</b>
            <span className="block text-11 text-muted mt-0.75">{action.meta}</span>
          </div>
          <Link href={hrefFor(action.id)} className="btn btn-ghost h-8.5 px-4 text-12">{action.cta}</Link>
        </div>
      ))}
    </div>
  )
}
