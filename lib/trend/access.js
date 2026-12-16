// lib/trend/access.js — server only. Who may read trend snapshots, and which ones (Project trends, Jim 16 Dec 2026).
//   GLOBAL_ADMIN (comma list of emails, Timebars Ltd. staff)          -> any organisation, one at a time
//   primary_role Administrator or Project Manager, with a customer_id  -> every snapshot of that Customer ID, also of
//                                                                         pubsets deleted since (Jim, 15 Dec 2026)
//   anyone else signed in                                              -> snapshots of pubsets they own (Jim, 16 Dec 2026)
// The role and customer_id are read again from Strapi with the caller's own login, so a stale session cannot widen
// access, and the tenant is always set here, never taken from the browser. Never two organisations at once.
import { auth } from '@/auth/auth'
import { API_URL } from '@/config/site'
import { trendScope } from '@/lib/trend/accessRules'

export { trendScope, tenantFilter, snapshotInTenant } from '@/lib/trend/accessRules'

const strapiBase = () => (process.env.STRAPI_URL || API_URL || '').replace(/\/+$/, '')

export async function getTrendCaller() {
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
    console.error('trends: could not read the caller from Strapi:', e.message)
  }
  return { session, user, access: trendScope(user) }
}
