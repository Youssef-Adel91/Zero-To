import Link from 'next/link'
import { meta } from '@/lib/i18n'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper p-content">
      <div className="card p-10 text-center max-w-560">
        <h1 className="text-15 font-bold">{meta.notFoundTitle}</h1>
        <p className="text-12.5 text-muted mt-2 leading-1.8">{meta.notFoundBody}</p>
        <Link href="/" className="btn btn-ghost btn-sm mt-4">{meta.notFoundCta}</Link>
      </div>
    </div>
  )
}
