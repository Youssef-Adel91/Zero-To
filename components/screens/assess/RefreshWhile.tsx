'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** How often step 2 asks the API again while a file is still being read. */
const POLL_MS = 1200

/** Re-reads the server view on a timer while `active` is true, then stops. */
export default function RefreshWhile({ active }: { active: boolean }) {
  const router = useRouter()
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => router.refresh(), POLL_MS)
    return () => window.clearInterval(timer)
  }, [active, router])
  return null
}
