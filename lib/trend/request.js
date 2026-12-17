// lib/trend/request.js — server only. The checks every Trends route runs first (Project trends, Jim 16 Dec 2026):
// trends on, the trend store set up, a signed-in caller, and the one tenant filter (lib/trend/access.js).
import { getTrendCaller, tenantFilter } from '@/lib/trend/access'
import { trendEnabled, trendStoreConfig } from '@/lib/trend/store'

const fail = (error, status) => ({ fail: Response.json({ error }, { status }) })

export const isoParam = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '')

/** -> { fail: Response } or { cfg, access, filter, user, params, jwt } */
export async function trendRequest(request, { needTenant = true } = {}) {
  if (!trendEnabled()) return fail('Project trends are not turned on for this Timebars Cloud.', 404)
  const cfg = trendStoreConfig()
  if (!cfg) return fail('Project trends are on, but the trend store is not set up on the server (TREND_STRAPI_URL, TREND_STRAPI_TOKEN).', 503)
  const { session, user, access } = await getTrendCaller()
  if (!session) return fail('Sign in first', 401)
  if (!access) return fail('Your account could not be read. Sign in again.', 403)
  const params = new URL(request.url).searchParams
  const filter = tenantFilter(access, params.get('customer_id'))
  if (needTenant && filter.error) return fail(filter.error, 400)
  return { cfg, access, filter, user, params, jwt: session.jwt }
}

export const MAX_IDS = 200

/** The ids of a POST body: unique, at most MAX_IDS. */
export async function readIds(request) {
  let body
  try { body = await request.json() } catch { return { error: 'Body must be JSON.' } }
  const ids = [...new Set((Array.isArray(body?.ids) ? body.ids : []).map(s => String(s || '').trim()).filter(Boolean))]
  if (!ids.length) return { error: 'Tick at least one snapshot.' }
  if (ids.length > MAX_IDS) return { error: `At most ${MAX_IDS} at a time.` }
  return { ids, body }
}
