// lib/notifications/access.js — server only. Who is calling a notifications page or route.
// The role is read again from Strapi with the caller's own login, so a stale session cannot open the
// Administrator-only setup (IT) page or send a test.

import { auth } from '@/auth/auth'
import { API_URL } from '@/config/site'
import { isAdminRole } from '@/lib/auth/roles'

const strapiBase = () => (process.env.STRAPI_URL || API_URL || '').replace(/\/+$/, '')

export async function getNotificationCaller() {
  const session = await auth()
  const jwt = session?.jwt
  if (!jwt) return { session: null, jwt: null, user: null, isAdmin: false }
  let user = null
  try {
    const res = await fetch(`${strapiBase()}/users/me`, {
      headers: { Authorization: `Bearer ${jwt}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (res.ok) user = await res.json()
  } catch (e) {
    console.error('notifications: could not read the caller from Strapi:', e.message)
  }
  if (!user) return { session, jwt: null, user: null, isAdmin: false }
  return { session, jwt, user, isAdmin: isAdminRole(user.primary_role) }
}
