// lib/usage/server.js — server only. Allowances and usage counters (plan step 4, Jim 21 Dec 2026). Rules: ./rules.js.
//
// - Allowances: the organisation's live orders, read with STRAPI_ADMIN_TOKEN (a person cannot read their colleagues'
//   orders), with each order's Product row; kept 5 minutes per organisation.
// - Counters (AI credits, texts, messages): tbactivity (POST /usage/add, GET /usage/read, X-Activity-Key).
//   Snapshots: counted in the trend Strapi (live + archived; the recycle bin does not count).
// - Fails open: no ACTIVITY_URL, tbactivity or Strapi down, or no allowance found = the call goes ahead (logged).
//   A limit must never stop a paying customer because one of our own services is down.
// - Not limited: GLOBAL_ADMIN, LICENSING_MODE=self-managed, self-managed contracts, AI_REQUIRE_LOGIN=false (the caller).
import { strapiAdmin } from '@/lib/strapiAdmin'
import { isExpiredPastGrace } from '@/lib/license/expiry'
import { isGlobalAdmin } from '@/lib/activity/globalAdmin'
import { trendStoreConfig, call as trendCall } from '@/lib/trend/store'
import { USAGE_KINDS, usageKind, pooledAllowances, standing, topupTotals, limitText, warnText } from '@/lib/usage/rules'

const TIMEOUT_MS = 3000
const ALLOWANCE_TTL_MS = 5 * 60 * 1000
const TOPUP_RECHECK_MS = 20 * 1000 // when an allowance is used up, look for a new top-up at most this often

const counterConfig = () => {
  const base = String(process.env.ACTIVITY_URL || '').replace(/\/+$/, '')
  const key = process.env.ACTIVITY_INGEST_KEY || ''
  return base && key ? { base, key } : null
}

export const limitsOff = (email) =>
  String(process.env.LICENSING_MODE || '').trim().toLowerCase() === 'self-managed' || isGlobalAdmin(email)

/** The tenant key used for counters: the Customer ID (everyone has one since 14 Nov 2026). */
export const orgKey = ({ customerId } = {}) => (customerId ? String(customerId).slice(0, 40) : '')

// --- allowances ---------------------------------------------------------------------------------------------------
const flat = (row) => (row?.attributes ? { id: row.id, ...row.attributes } : row)
const relation = (v) => flat(v?.data ?? v) || null
const allowanceCache = new Map()

const LIMIT_FIELDS = USAGE_KINDS.map(k => k.field)

/** { unlimited } | { ai, texts, messages, snapshots } | null (could not read). */
export async function orgAllowances({ customerId, email }) {
  const key = `${customerId || ''}|${String(email || '').toLowerCase()}`
  const hit = allowanceCache.get(key)
  if (hit && hit.until > Date.now()) return hit.value
  let value = null
  try {
    const who = []
    if (customerId) who.push(`filters[$or][${who.length}][customer_id][$eq]=${encodeURIComponent(customerId)}`)
    if (email) who.push(`filters[$or][${who.length}][owner][$eqi]=${encodeURIComponent(email)}`)
    if (!who.length) return null
    const productFields = ['product_code', ...LIMIT_FIELDS].map((f, i) => `populate[product][fields][${i}]=${f}`).join('&')
    const body = await strapiAdmin(`/orders?${who.join('&')}&filters[active_status][$eq]=true&${productFields}&pagination[pageSize]=100`)
    const orders = (body?.data || []).map(flat)
      .filter(o => !isExpiredPastGrace(o.expires_on))
      .map(o => ({ ...o, product: relation(o.product) }))
    value = pooledAllowances(orders)
  } catch (e) {
    console.error('usage: could not read allowances:', e.message)
    return null
  }
  if (allowanceCache.size > 2000) allowanceCache.clear()
  allowanceCache.set(key, { until: Date.now() + ALLOWANCE_TTL_MS, value })
  return value
}

// --- top-ups bought on tbwww (/sales/topup, lib/orders/topup.js there) ----------------------------------------------
const monthNow = () => new Date().toISOString().slice(0, 7)
const topupCache = new Map() // `${customerId}|${month}` -> { at, value }

/** What the organisation bought for this month: { ai, texts, messages }. Nothing (logged) when Strapi cannot be read. */
export async function orgTopups(customerId, month = monthNow(), { maxAgeMs = ALLOWANCE_TTL_MS } = {}) {
  const none = { ai: 0, texts: 0, messages: 0 }
  if (!customerId) return none
  const key = `${customerId}|${month}`
  const hit = topupCache.get(key)
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.value
  let value = hit?.value || none
  try {
    const body = await strapiAdmin(`/orders?filters[order_type][$eq]=topup&filters[tb_status][$eq]=paid&filters[customer_id][$eq]=${encodeURIComponent(customerId)}`
      + `&filters[topup_month][$eq]=${month}&pagination[pageSize]=100`)
    value = topupTotals((body?.data || []).map(flat), month)
  } catch (e) {
    console.error('usage: could not read top-ups:', e.message)
  }
  if (topupCache.size > 2000) topupCache.clear()
  topupCache.set(key, { at: Date.now(), value })
  return value
}

// --- counters (tbactivity) ----------------------------------------------------------------------------------------
async function counterCall(path, init = {}) {
  const cfg = counterConfig()
  if (!cfg) return null
  try {
    const res = await fetch(`${cfg.base}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'X-Activity-Key': cfg.key, ...(init.headers || {}) },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) { console.error(`usage: tbactivity ${path.split('?')[0]} answered ${res.status}`); return null }
    return await res.json()
  } catch (e) {
    console.error(`usage: tbactivity ${path.split('?')[0]}:`, e.message)
    return null
  }
}

/** This month's counters: { month, totals: { ai: { used, tokens, extra }, ... }, people } for one organisation. */
export const readOrgUsage = (customerId, month) =>
  counterCall(`/usage/read?customer_id=${encodeURIComponent(customerId)}${month ? `&month=${encodeURIComponent(month)}` : ''}`)

/** Every organisation's counters (GLOBAL_ADMIN only; the caller checks). */
export const readAllUsage = (month) => counterCall(`/usage/read?scope=all${month ? `&month=${encodeURIComponent(month)}` : ''}`)

/** Tokens of every AI call in a month, by organisation, route and model (GLOBAL_ADMIN only; the caller checks). */
export const readAiCalls = (month) => counterCall(`/usage/ai-calls?scope=all${month ? `&month=${encodeURIComponent(month)}` : ''}`)

/** GLOBAL_ADMIN only (the caller checks): extra allowance for one organisation for one month. */
export const setUsageExtra = (data) => counterCall('/usage/extra', { method: 'POST', body: JSON.stringify(data) })

const addCount = (customerId, kind, email, count) =>
  counterCall('/usage/add', { method: 'POST', body: JSON.stringify({ customer_id: customerId, kind, email, count }) })

// --- snapshots (trend Strapi) -------------------------------------------------------------------------------------
async function totalOf(cfg, path) {
  const body = await trendCall(cfg, `${path}&fields[0]=Customer_id&pagination[pageSize]=1`, { timeoutMs: 10000 })
  return Number(body?.meta?.pagination?.total) || 0
}

/** Live + archived snapshots of one organisation, or null when the trend store cannot be read. */
export async function countSnapshots(customerId) {
  const cfg = trendStoreConfig()
  if (!cfg || !customerId) return null
  const who = `filters[Customer_id][$eq]=${encodeURIComponent(customerId)}`
  try {
    const [live, archived] = await Promise.all([
      totalOf(cfg, `/trend-snapshots?${who}`),
      totalOf(cfg, `/trend-archives?${who}&filters[state][$eq]=archived`),
    ])
    return live + archived
  } catch (e) {
    console.error('usage: could not count snapshots:', e.message)
    return null
  }
}

// --- the checks the routes call -----------------------------------------------------------------------------------
const OK = Object.freeze({ ok: true })

/**
 * Before a call that uses an allowance: counts it (AI, texts, messages) and says whether it may go ahead.
 * who: { customerId, email }. count: credits / messages this call uses.
 * @returns {{ ok: true, warning? } | { ok: false, status: 429, message, limit: kind }}
 */
export async function spendAllowance(kindKey, who, count = 1) {
  const kind = usageKind(kindKey)
  const customerId = orgKey(who)
  if (!kind || !kind.monthly || !customerId || limitsOff(who?.email) || !counterConfig()) return OK
  const allowances = await orgAllowances({ customerId, email: who.email })
  if (!allowances || allowances.unlimited) return OK
  if (!allowances[kind.key]) {
    console.warn(`usage: no ${kind.key} allowance found for ${customerId}; letting it through`)
    return OK
  }
  const now = await readOrgUsage(customerId)
  if (!now) return OK
  const given = now.totals?.[kind.key]?.extra || 0
  let bought = (await orgTopups(customerId))[kind.key]
  let before = standing(kind.key, now.totals?.[kind.key]?.used, allowances[kind.key], given + bought, count)
  if (before.full) { // a top-up paid a moment ago
    bought = (await orgTopups(customerId, monthNow(), { maxAgeMs: TOPUP_RECHECK_MS }))[kind.key]
    before = standing(kind.key, now.totals?.[kind.key]?.used, allowances[kind.key], given + bought, count)
  }
  if (before.full) return { ok: false, status: 429, message: limitText(kind.key), limit: kind.key }
  const after = await addCount(customerId, kind.key, who.email, count)
  const s = after ? standing(kind.key, after.used, allowances[kind.key], after.extra + bought) : before
  return s.warn ? { ok: true, warning: warnText(kind.key, s) } : OK
}

/** Before a trend capture: may this organisation keep one more snapshot? Also gives how many are left. */
export async function snapshotRoom(who) {
  const customerId = orgKey(who)
  if (!customerId || limitsOff(who?.email)) return { ok: true, left: null }
  const allowances = await orgAllowances({ customerId, email: who.email })
  if (!allowances || allowances.unlimited || !allowances.snapshots) return { ok: true, left: null }
  const kept = await countSnapshots(customerId)
  if (kept === null) return { ok: true, left: null }
  const extra = (await readOrgUsage(customerId))?.totals?.snapshots?.extra || 0
  const s = standing('snapshots', kept, allowances.snapshots, extra, 1)
  return s.full
    ? { ok: false, status: 429, message: limitText('snapshots'), limit: 'snapshots', left: 0, standing: s }
    : { ok: true, left: s.left, warning: s.warn ? warnText('snapshots', s) : null, standing: s }
}

/** Everything the Usage page shows for one organisation. */
export async function orgUsageSummary(who, month) {
  const customerId = orgKey(who)
  const [allowances, counters, snapshots, bought] = await Promise.all([
    orgAllowances({ customerId, email: who.email }),
    customerId ? readOrgUsage(customerId, month) : null,
    customerId ? countSnapshots(customerId) : null,
    orgTopups(customerId, month, { maxAgeMs: TOPUP_RECHECK_MS }),
  ])
  const meters = USAGE_KINDS.map(kind => {
    const used = kind.key === 'snapshots' ? snapshots : counters?.totals?.[kind.key]?.used
    const extra = (counters?.totals?.[kind.key]?.extra || 0) + (bought[kind.key] || 0)
    const allowance = allowances?.unlimited ? null : (allowances?.[kind.key] ?? null)
    return {
      key: kind.key, label: kind.label, monthly: kind.monthly,
      known: used !== null && used !== undefined,
      unlimited: Boolean(allowances?.unlimited || limitsOff(who.email)),
      allowance, extra,
      ...(allowance !== null ? standing(kind.key, used ?? 0, allowance, extra) : { used: used ?? 0 }),
    }
  })
  return { customerId, month: counters?.month || new Date().toISOString().slice(0, 7), meters, people: (counters?.people || []).filter(p => p.count > 0).map(({ kind, email, count }) => ({ kind, email, count })), countersOn: Boolean(counterConfig()) }
}
