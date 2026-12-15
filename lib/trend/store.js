// lib/trend/store.js — server only. The trend Strapi: its own Strapi 5 and database, reached only by Timebars Cloud
// over tbnet (Project trends, Jim 15 Dec 2026). Users never call it; every call uses TREND_STRAPI_TOKEN.
//
// Collection `trend-snapshots` (draft & publish off): one entry per snapshot, small fields + JSON `bars`, `metadata`,
// `projects` (lib/trend/transform.js). Written for Strapi 5 directly: flat rows, addressed by `documentId`
// (lib/strapiCompat.js only rewrites calls to the main API_URL).
//
// Settings (.env.local / .secrets.env, written by tbown):
//   TREND_ENABLED=true        the switch; anything else = no trend routes or pages
//   TREND_STRAPI_URL          e.g. http://tbtrend-strapi:1340/api
//   TREND_STRAPI_TOKEN        full-access API token of the trend Strapi (server only, never NEXT_PUBLIC_)

export const SNAPSHOT_LIST_FIELDS = ['pubset_id', 'pubset_name', 'source_product', 'owner', 'Customer_id', 'report_date',
  'label', 'captured_at', 'captured_by', 'includes_allocations', 'bar_count', 'field_version']

export const trendEnabled = (env = process.env) => String(env.TREND_ENABLED || '').trim().toLowerCase() === 'true'

/** { url, token } or null when the trend Strapi is not set up. */
export function trendStoreConfig(env = process.env) {
  const url = String(env.TREND_STRAPI_URL || '').trim().replace(/\/+$/, '')
  const token = String(env.TREND_STRAPI_TOKEN || '').trim()
  return url && token ? { url, token } : null
}

export class TrendStoreError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

async function call(cfg, path, init = {}) {
  let res
  try {
    res = await fetch(`${cfg.url}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.token}`, ...(init.headers || {}) },
      cache: 'no-store',
      signal: AbortSignal.timeout(init.timeoutMs || 60000),
    })
  } catch (e) {
    throw new TrendStoreError(`The trend store could not be reached (${e.message}).`, 503)
  }
  if (res.status === 204) return null
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const why = body?.error?.message || `answered ${res.status}`
    throw new TrendStoreError(`The trend store ${why}.`, res.status === 413 ? 413 : 502)
  }
  return body
}

const fieldsQuery = (fields) => fields.map((f, i) => `fields[${i}]=${encodeURIComponent(f)}`).join('&')

/** Snapshots of one pubset on one report date (small fields only). */
export async function findSnapshots(cfg, pubsetId, reportDate) {
  const q = `filters[pubset_id][$eq]=${Number(pubsetId)}&filters[report_date][$eq]=${encodeURIComponent(reportDate)}`
    + `&${fieldsQuery(SNAPSHOT_LIST_FIELDS)}&pagination[pageSize]=100&sort=captured_at:asc`
  const body = await call(cfg, `/trend-snapshots?${q}`)
  return Array.isArray(body?.data) ? body.data : []
}

/**
 * Pure rule for one pubset and report date (Jim, 15 Dec 2026): an earlier snapshot without a label is replaced
 * (also when the new one has a label); a labelled one is kept and the new one is added.
 * @returns {{ replace: object|null, kept: number }}
 */
export function planUpsert(existing) {
  const unlabelled = (existing || []).filter(s => !String(s?.label || '').trim())
  return { replace: unlabelled[0] || null, kept: (existing || []).length - unlabelled.length }
}

/** Writes one snapshot from buildSnapshot(). Answers { status: 'captured' | 'replaced', documentId, kept }. */
export async function upsertSnapshot(cfg, snapshot) {
  const { meta, bars, metadata, projects } = snapshot
  const data = { ...meta, bars, metadata, projects }
  const { replace, kept } = planUpsert(await findSnapshots(cfg, meta.pubset_id, meta.report_date))
  if (replace?.documentId) {
    const body = await call(cfg, `/trend-snapshots/${encodeURIComponent(replace.documentId)}`, {
      method: 'PUT', body: JSON.stringify({ data }), timeoutMs: 120000,
    })
    return { status: 'replaced', documentId: body?.data?.documentId || replace.documentId, kept }
  }
  const body = await call(cfg, '/trend-snapshots', { method: 'POST', body: JSON.stringify({ data }), timeoutMs: 120000 })
  return { status: 'captured', documentId: body?.data?.documentId || null, kept }
}
