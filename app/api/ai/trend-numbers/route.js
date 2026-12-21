// /api/ai/trend-numbers: the Timebars app (tbrunp scripts/tbTrendCapture.js) calls it at /ai/trend-numbers before the
// capture popup (Project trends, Jim 16 Dec 2026). Answers the Project Numbers that already have trend history in the
// caller's organisation (or, without a Customer ID, in pubsets they own), each with the name it was last captured
// under: the app locks those numbers on the Project form and warns when a number comes back under another name
// (a copied project that kept its number). Authorization: Bearer <the user's Strapi login>. Contract: lib/ai/contract.md.
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { API_URL } from '@/config/site'
import { trendEnabled, trendStoreConfig, listSnapshots, TrendStoreError } from '@/lib/trend/store'
import { projectsOfList } from '@/lib/trend/projects'
import { snapshotRoom } from '@/lib/usage/server'

export const dynamic = 'force-dynamic'

const json = (request, data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { ...corsHeaders(request), 'Content-Type': 'application/json', 'Cache-Control': 'no-store, private' },
})
const strapiBase = () => (process.env.STRAPI_URL || API_URL || '').replace(/\/+$/, '')

export async function OPTIONS(request) {
  return optionsResponse(request)
}

/** Pure: the caller's own tenant (a global admin is treated as the member of their own organisation here). */
export function ownTenant(user) {
  if (!user?.email) return null
  return user.customer_id ? { customerId: String(user.customer_id) } : { owner: String(user.email).trim().toLowerCase() }
}

export async function GET(request) {
  if (!trendEnabled()) return json(request, { error: 'Project trends are not turned on for this Timebars Cloud.' }, 404)
  const denied = await guard(request)
  if (denied) return denied
  const store = trendStoreConfig()
  if (!store) return json(request, { error: 'Project trends are on, but the trend store is not set up on the server.' }, 503)
  const jwt = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  let user = null
  try {
    const res = await fetch(`${strapiBase()}/users/me`, { headers: { Authorization: `Bearer ${jwt}` }, cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (res.ok) user = await res.json()
  } catch { /* answered below */ }
  const tenant = ownTenant(user)
  if (!tenant) return json(request, { error: 'Could not check your login right now.' }, 503)
  try {
    const numbers = projectsOfList(await listSnapshots(store, tenant, { max: 2000 }))
      .map(({ number, name, lastReportDate, pubset }) => ({ number, name, lastReportDate, pubset }))
    // Snapshots left in the organisation's allowance (lib/usage, Jim 21 Dec 2026): null = no limit or not known.
    const room = await snapshotRoom({ customerId: user.customer_id, email: user.email })
    return json(request, { numbers, snapshotsLeft: room.left, snapshotsWarning: room.warning || null, snapshotsFull: !room.ok })
  } catch (e) {
    const status = e instanceof TrendStoreError ? e.status : 500
    return json(request, { error: e.message || 'The trend store could not be read.' }, status)
  }
}
