// /api/ai/trend-capture: the Timebars app (tbrunp scripts/tbTrendCapture.js) calls it at /ai/trend-capture after the
// user says Capture in the popup that follows a Publish of a pubset with Trend ticked (Project trends, Jim 15 Dec 2026).
// Request { pubsetId, statusDate?, includeL5?, label? }, Authorization: Bearer <the user's Strapi login>.
// No project data comes from the browser: the pubset is read from the main Strapi with the user's own login (which
// proves they may read it), turned into star-schema rows (lib/trend/transform.js) and written to the trend Strapi
// with the server's token (lib/trend/store.js). One snapshot per pubset per report date. Projects are keyed by their
// Project Number (field version 4, Jim 16 Dec 2026): one without a number, or with a number used twice, is skipped.
// Contract: lib/ai/contract.md.
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { API_URL } from '@/config/site'
import { buildSnapshot, reportDateOf } from '@/lib/trend/transform'
import { toIsoDate } from '@/lib/trend/dates'
import { trendEnabled, trendStoreConfig, upsertSnapshot, listSnapshots, TrendStoreError } from '@/lib/trend/store'
import { snapshotRoom } from '@/lib/usage/server'
import { projectsOfList } from '@/lib/trend/projects'
import { reportDateProblems, reportDateMessage } from '@/lib/trend/archiveRules'

export const dynamic = 'force-dynamic'

const json = (request, data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { ...corsHeaders(request), 'Content-Type': 'application/json', 'Cache-Control': 'no-store, private' },
})

const PUBSET_FIELDS = ['name', 'owner', 'Customer_id', 'source_product', 'trend_capture', 'tb', 'tbmdjoined', 'tbadminpanel', 'tbbaseline']
const strapiBase = () => (process.env.STRAPI_URL || API_URL || '').replace(/\/+$/, '')

export async function OPTIONS(request) {
  return optionsResponse(request)
}

export async function GET(request) {
  return json(request, { error: 'Method not allowed. Use POST.' }, 405)
}

export async function POST(request) {
  if (!trendEnabled()) return json(request, { error: 'Project trends are not turned on for this Timebars Cloud.' }, 404)
  const denied = await guard(request, { addon: 'trend' })
  if (denied) return denied
  const store = trendStoreConfig()
  if (!store) return json(request, { error: 'Project trends are on, but TREND_STRAPI_URL or TREND_STRAPI_TOKEN is not set on the server.' }, 503)

  let body
  try { body = await request.json() } catch { return json(request, { error: 'Body must be JSON.' }, 400) }
  const pubsetId = Number(body?.pubsetId)
  if (!Number.isInteger(pubsetId) || pubsetId <= 0) return json(request, { error: 'Missing or bad pubsetId.' }, 400)
  const label = String(body?.label ?? '').trim().slice(0, 100)
  const includeL5 = body?.includeL5 === true
  const jwt = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const headers = { Authorization: `Bearer ${jwt}` }

  // Who captures: the user of this login (guard() has already checked it).
  let user = null
  try {
    const res = await fetch(`${strapiBase()}/users/me`, { headers, cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (res.ok) user = await res.json()
  } catch { /* answered below */ }
  if (!user?.email) return json(request, { error: 'Could not check your login right now.' }, 503)

  // The pubset, read with the user's own login: Strapi refuses a pubset they may not read.
  const fields = PUBSET_FIELDS.map((f, i) => `fields[${i}]=${f}`).join('&')
  let attrs = null
  try {
    const res = await fetch(`${API_URL}/timebars/${pubsetId}?${fields}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(60000) })
    if (res.status === 400) {
      return json(request, { error: 'The Strapi timebars content type needs the Boolean field "trend_capture" (default false).' }, 409)
    }
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      return json(request, { error: 'This pubset cannot be read with your login.' }, 403)
    }
    if (!res.ok) return json(request, { error: `Strapi answered ${res.status} for the pubset.` }, 502)
    const data = (await res.json())?.data
    attrs = data?.attributes || data
  } catch (e) {
    return json(request, { error: `The pubset could not be read (${e.message}).` }, 502)
  }
  if (!attrs) return json(request, { error: 'This pubset cannot be read with your login.' }, 403)
  if (attrs.trend_capture !== true) return json(request, { error: 'Trend is not ticked for this pubset.' }, 409)

  const reportDate = reportDateOf(attrs.tbadminpanel)
  if (!reportDate) return json(request, { error: 'The published pubset has no report date (Status Date). Set it and publish again.' }, 422)
  const sent = toIsoDate(body?.statusDate)
  if (sent && sent !== reportDate) {
    console.log(`trend-capture: pubset ${pubsetId} was published with report date ${reportDate}, the app said ${sent}; using ${reportDate}`)
  }
  if (!Array.isArray(attrs.tb) || attrs.tb.length === 0) {
    return json(request, { error: 'The published pubset has no bars yet. Publish it, then capture.' }, 422)
  }

  const snapshot = buildSnapshot({
    tb: attrs.tb, tbmdjoined: attrs.tbmdjoined, tbbaseline: attrs.tbbaseline, reportDate, includeL5, label,
    pubset: { id: pubsetId, name: attrs.name, source_product: attrs.source_product, owner: attrs.owner, Customer_id: attrs.Customer_id },
    capturedBy: user.email,
  })
  // Projects are keyed by their Project Number (field version 4): none left = nothing to store.
  const skipped = snapshot.skipped || []
  if (!snapshot.projects.length) {
    return json(request, {
      error: 'No Project in this pubset has its own Project Number, so nothing was captured. Give each Project a Project Number (used once per pubset) and publish again.',
      skipped,
    }, 422)
  }
  try {
    // A trend only moves forward (Jim, 17 Dec 2026): refused when a Project in it already has a live snapshot with a
    // later report date. Per Project Number, in the snapshot's own tenant; archived and deleted ones do not count.
    const tenant = attrs.Customer_id ? { customerId: String(attrs.Customer_id) } : { owner: String(attrs.owner || user.email).trim().toLowerCase() }
    const later = []
    for (const p of snapshot.meta.project_list || []) {
      later.push(...reportDateProblems([p], reportDate, projectsOfList(await listSnapshots(store, tenant, { projectNumber: p.number, max: 500 }))))
    }
    if (later.length) {
      return json(request, { error: reportDateMessage(later, reportDate), reportDateBehind: later, reportDate }, 409)
    }
    // Snapshots kept are capped per seat, pooled for the organisation (lib/usage, Jim 21 Dec 2026).
    const room = await snapshotRoom({ customerId: attrs.Customer_id || user.customer_id, email: user.email })
    if (!room.ok) return json(request, { error: room.message, limit: 'snapshots' }, 429)
    const saved = await upsertSnapshot(store, snapshot)
    const bytes = Buffer.byteLength(JSON.stringify(snapshot))
    console.log(`trend-capture: ${saved.status} pubset ${pubsetId} ${reportDate} by ${user.email}: ${snapshot.meta.bar_count} bars, ${bytes} bytes`)
    return json(request, {
      status: saved.status, snapshotId: saved.documentId, reportDate, barCount: snapshot.meta.bar_count,
      bytes, keptLabelled: saved.kept, projects: snapshot.meta.project_list, skipped,
      snapshotsLeft: room.left === null ? null : Math.max(0, room.left - (saved.status === 'captured' ? 1 : 0)),
      usageWarning: room.warning || null,
    })
  } catch (e) {
    const status = e instanceof TrendStoreError ? e.status : 500
    console.error(`trend-capture: pubset ${pubsetId} not saved:`, e.message)
    return json(request, { error: e.message || 'The snapshot could not be saved.' }, status)
  }
}
