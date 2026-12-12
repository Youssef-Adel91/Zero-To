import { common } from '@/lib/i18n'

/** Route that exists but has no screen yet. Keeps navigation honest. */
export default function Placeholder({ title }: { title: string }) {
  return (
    <div>
      <div className="phead"><h1>{title}</h1><p>{common.emptyBody}</p></div>
    </div>
  )
}
