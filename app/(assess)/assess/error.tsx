'use client'

import { useRouter } from 'next/navigation'
import Failed from '@/components/states/Failed'

export default function Error() {
  const router = useRouter()
  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-6">
      <Failed onRetry={() => router.refresh()} />
    </div>
  )
}
