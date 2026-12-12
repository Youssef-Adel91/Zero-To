'use client'

import Failed from '@/components/states/Failed'

export default function StudentError({ reset }: { error: Error; reset: () => void }) {
  return <Failed onRetry={reset} />
}
