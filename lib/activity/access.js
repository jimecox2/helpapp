// lib/activity/access.js — server only. Who may read activity logs, and which tenant (Jim, 3 Dec 2026).
//   GLOBAL_ADMIN (comma list of emails in .env.local, Timebars Ltd. staff; either LICENSING_MODE) -> every tenant
//   primary_role Administrator or Project Manager, with a customer_id                               -> own tenant only
//   anyone else                                                                                      -> nothing
// The role and customer_id are read again from Strapi with the caller's own login, so a stale session
// cannot widen access. Every activity page and route goes through getActivityCaller().

import { auth } from '@/auth/auth'
import { API_URL } from '@/config/site'
import { isAdminRole, isProjectManagerRole } from '@/lib/auth/roles'

const strapiBase = () => (process.env.STRAPI_URL || API_URL || '').replace(/\/+$/, '')
import { isGlobalAdmin } from '@/lib/activity/globalAdmin'

export { isGlobalAdmin }

/** Pure rule: a Strapi user -> { scope: 'all' } | { customerId } | null. */
export function activityScope(user, env = process.env) {
  if (!user?.email) return null
  if (isGlobalAdmin(user.email, env)) return { scope: 'all' }
  if ((isAdminRole(user.primary_role) || isProjectManagerRole(user.primary_role)) && user.customer_id) {
    return { customerId: String(user.customer_id) }
  }
  return null
}

export async function getActivityCaller() {
  const session = await auth()
  const jwt = session?.jwt
  if (!jwt) return { session: null, access: null }
  let user = null
  try {
    const res = await fetch(`${strapiBase()}/users/me`, {
      headers: { Authorization: `Bearer ${jwt}` }, cache: 'no-store', signal: AbortSignal.timeout(5000),
    })
    if (res.ok) user = await res.json()
  } catch (e) {
    console.error('activity: could not read the caller from Strapi:', e.message)
  }
  return { session, user, access: activityScope(user) }
}

/** Query string for tbactivity's read API, with the tenant rule applied (never taken from the browser). */
export function readQuery(access, filters) {
  const q = new URLSearchParams()
  for (const k of ['from', 'to', 'app', 'product', 'event', 'email', 'path', 'limit', 'offset']) {
    const v = filters?.[k]
    if (v !== undefined && v !== null && String(v).trim() !== '') q.set(k, String(v).trim().slice(0, 200))
  }
  if (access.scope === 'all') {
    q.set('scope', 'all')
    if (filters?.customer_id) q.set('customer_id', String(filters.customer_id).trim().slice(0, 40))
  } else {
    q.set('customer_id', access.customerId)
  }
  return q
}
