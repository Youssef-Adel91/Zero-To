import { common } from '@/lib/i18n'

/** Empty screen. Pages pass a title and body when they know why there is nothing to show. */
export default function Empty({ title = common.emptyTitle, body = common.emptyBody }: { title?: string; body?: string }) {
  return (
    <div className="card p-10 text-center max-w-560">
      <h2 className="text-15 font-bold">{title}</h2>
      <p className="text-12.5 text-muted mt-2 leading-1.8">{body}</p>
    </div>
  )
}
