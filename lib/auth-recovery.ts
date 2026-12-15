/**
 * The reset page (/login/reset) only accepts a session that a recovery link opened a moment
 * ago. /auth/callback sets this cookie when the link's next is /login/reset; without it a
 * signed-in visitor would land on "new password" by typing the URL.
 */
export const RECOVERY_COOKIE = 'zt_recovery'
export const RECOVERY_PATH = '/login/reset'
/** Fifteen minutes to choose the new password after opening the link. */
export const RECOVERY_MAX_AGE = 15 * 60
