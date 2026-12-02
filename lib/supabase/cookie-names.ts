/**
 * One sign-in for everyone (students, staff and super admins), so the whole
 * app uses a single Supabase auth cookie. Kept as a function so callers stay
 * unchanged.
 */
export const AUTH_COOKIE = 'sb-rethink-session'

export function authCookieName(_pathname?: string): string {
  return AUTH_COOKIE
}
