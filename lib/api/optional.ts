import { ApiError } from './client'

/**
 * Runs a read that can fail for an account that is not set up yet (a student with
 * no cohort, a coach not on any cohort). Those errors become `{ view: null, reason }`
 * so the page can say why it is empty; every other error is thrown as before.
 */
export async function optional<T, R extends string>(
  read: Promise<T>,
  reasons: Record<string, R>,
): Promise<{ view: T | null; reason: R | null }> {
  try {
    return { view: await read, reason: null }
  } catch (error) {
    const reason = error instanceof ApiError && error.code ? reasons[error.code] : undefined
    if (reason) return { view: null, reason }
    throw error
  }
}
