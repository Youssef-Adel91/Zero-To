/**
 * The public assessment has no account. The browser keeps a random token in an
 * httpOnly cookie; the database only ever sees its sha256 (private.visitor_hash).
 */
import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { ApiError } from '../client'

const COOKIE = 'zt_visitor'
const THIRTY_DAYS = 60 * 60 * 24 * 30

/** The current token, or a 404 the funnel screens already handle as "start again". */
export function readVisitor(): string {
  const token = cookies().get(COOKIE)?.value
  if (!token) throw new ApiError(404, 'ابدأ التقييم من الأول.', 'no_session')
  return token
}

/** Server actions only: returns the token, creating it on the first step. */
export function ensureVisitor(): string {
  const store = cookies()
  const existing = store.get(COOKIE)?.value
  if (existing) return existing
  const token = randomBytes(32).toString('base64url')
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: THIRTY_DAYS,
  })
  return token
}
