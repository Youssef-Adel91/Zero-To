'use client'

import Failed from '@/components/states/Failed'

export default function RoleError({ reset }: { error: Error; reset: () => void }) {
  return <Failed onRetry={reset} />
}
