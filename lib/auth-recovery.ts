/**
 * The reset page (/login/reset) only accepts a session that a recovery link opened a moment
 * ago. /auth/callback sets this cookie when the link's next is /login/reset; without it a
 * signed-in visitor would land on "new password" by typing the URL.
 */
export const RECOVERY_COOKIE = 'zt_recovery'
export const RECOVERY_PATH = '/login/reset'
/** Fifteen minutes to choose the new password after opening the link. */
export const RECOVERY_MAX_AGE = 15 * 60

/**
 * Off until custom SMTP is set up in Supabase. Without it Supabase only mails the project's
 * team, so "forgot password" would end on a generic error for every real student.
 * While false: the "forgot password?" link and the "recover" action on the wrong-password
 * alert are hidden, and /login/forgot redirects to /login. Turn back on by setting this to true.
 */
export const PASSWORD_RECOVERY_ENABLED = false
