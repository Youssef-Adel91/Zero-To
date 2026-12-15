/**
 * The only redirect targets accepted from ?next= or a form field: a path on this site.
 *
 * Accepted: a string that starts with exactly one "/" followed by something other than
 * "/" or "\" (or nothing). Rejected: absolute URLs ("https://..."), protocol-relative
 * "//host", "/\host" (browsers read the backslash as a slash), any backslash at all, and
 * any control character, because the URL parser drops tabs and newlines, which would turn
 * "/\t/host" into "//host".
 */
export function safeNext(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (!value.startsWith('/')) return null
  if (value.startsWith('//') || value.startsWith('/\\')) return null
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return null
  return value
}
