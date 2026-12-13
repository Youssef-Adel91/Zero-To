'use client'

import Failed from '@/components/states/Failed'

/** Last-resort boundary: catches a failing role layout (e.g. the shell request). */
export default function RootError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper p-content">
      <Failed onRetry={reset} />
    </div>
  )
}
