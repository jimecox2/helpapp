// lib/usage/rules.js — allowances for the add-ons (plan step 4, Jim 21 Dec 2026). Pure, no Node imports.
//
// - Four allowances, each tied to the add-on that pays for it: AI credits (ai), texts (alerts), emails and Pushover
//   messages (alerts), trend snapshots kept (trend).
// - The numbers are on the Strapi Product row (`limit_ai_credits`, `limit_texts`, `limit_messages`,
//   `limit_snapshots`, per seat); an empty field uses DEFAULT_LIMITS for the edition (T02 / T03). T01 has none.
// - Pooled for the organisation: the sum over its live orders that have the add-on, times their seats
//   (a personal order is one seat; seat orders are left out because their contract already counts them).
// - Top-ups bought online (tbwww /sales/topup, Jim 22 Dec 2026) add to that month's limit.
// - AI, texts and messages are per calendar month (UTC); snapshots are a standing count (live + archived).
// - 80 % shows a warning. AI may run 5 % over before it stops (Jim); texts, messages and snapshots stop at 100 %.
// - Not limited: GLOBAL_ADMIN staff, self-managed (on-prem) contracts, and sites with AI_REQUIRE_LOGIN=false.

export const USAGE_KINDS = [
  { key: 'ai', label: 'AI credits', unit: 'credits', addon: 'ai', field: 'limit_ai_credits', monthly: true, overrun: 0.05 },
  { key: 'texts', label: 'Text messages', unit: 'texts', addon: 'alerts', field: 'limit_texts', monthly: true, overrun: 0 },
  { key: 'messages', label: 'Emails and Pushover messages', unit: 'messages', addon: 'alerts', field: 'limit_messages', monthly: true, overrun: 0 },
  { key: 'snapshots', label: 'Trend snapshots kept', unit: 'snapshots', addon: 'trend', field: 'limit_snapshots', monthly: false, overrun: 0 },
]
export const usageKind = key => USAGE_KINDS.find(k => k.key === key) || null

/** Per seat, when the Product row's field is empty (Jim's numbers, 21 Dec 2026). */
export const DEFAULT_LIMITS = {
  2: { ai: 150, texts: 25, messages: 500, snapshots: 100 },
  3: { ai: 300, texts: 50, messages: 1000, snapshots: 250 },
}

export const WARN_AT = 0.8

/** AI credits per call: 1 for a question or a quick change, 3 for a job that writes a lot (a WBS, a whole project). */
const HEAVY_AI_ROUTES = new Set(['generate', 'create-project', 'create-wbs', 'portfolio-review', 'bcase', 'resource-plan', 'staff-tasks'])
export const aiCreditsFor = route => (HEAVY_AI_ROUTES.has(String(route)) ? 3 : 1)

/** The edition of a product code: 'TBT03' -> 3. 0 when unknown. */
export function editionOf(productCode) {
  const m = /T0?(\d)$/i.exec(String(productCode || ''))
  return m ? Number(m[1]) : 0
}

/** One order's allowance of one kind (already times its seats). */
export function orderAllowance(order, product, kindKey) {
  const kind = usageKind(kindKey)
  if (!kind) return 0
  const edition = editionOf(product?.product_code)
  if (edition < 2) return 0
  const own = Number(product?.[kind.field])
  const perSeat = Number.isFinite(own) && own > 0 ? own : (DEFAULT_LIMITS[edition]?.[kind.key] || 0)
  const seats = order?.order_type === 'contract' ? Math.max(1, Number(order.seats) || 1) : 1
  return perSeat * seats
}

const addonField = key => `addon_${key}`

/**
 * The organisation's allowances from its live orders: { unlimited } or { ai, texts, messages, snapshots }.
 * orders: [{ order_type, seats, checkout_session, addon_ai, ..., product: { product_code, limit_* } }], already live.
 */
export function pooledAllowances(orders) {
  const list = (orders || []).filter(o => o && o.order_type !== 'seat')
  if (list.some(o => o.checkout_session === 'self-managed')) return { unlimited: true }
  const out = {}
  for (const kind of USAGE_KINDS) {
    out[kind.key] = list.filter(o => o[addonField(kind.addon)] === true)
      .reduce((sum, o) => sum + orderAllowance(o, o.product, kind.key), 0)
  }
  return out
}

/** What paid top-up orders add to a month: { ai, texts, messages }. Orders: { order_type, tb_status, topup_kind, topup_qty, topup_month }. */
export function topupTotals(orders, month) {
  const out = { ai: 0, texts: 0, messages: 0 }
  for (const o of orders || []) {
    if (o?.order_type !== 'topup' || o.tb_status !== 'paid' || o.topup_month !== month || !(o.topup_kind in out)) continue
    out[o.topup_kind] += Math.max(0, Number(o.topup_qty) || 0)
  }
  return out
}

/**
 * Where a counter stands. limit = allowance + extra (given by staff, and bought as top-ups).
 * @returns {{ used, limit, left, percent, warn, full }}  full = the next use must be refused
 */
export function standing(kindKey, used, allowance, extra = 0, adding = 0) {
  const kind = usageKind(kindKey)
  const limit = Math.max(0, Number(allowance) || 0) + Math.max(0, Number(extra) || 0)
  const u = Math.max(0, Number(used) || 0)
  const hard = Math.floor(limit * (1 + (kind?.overrun || 0)))
  const percent = limit ? Math.round((u / limit) * 100) : (u ? 100 : 0)
  return {
    used: u, limit, left: Math.max(0, limit - u), percent,
    warn: limit > 0 && u >= limit * WARN_AT,
    full: u + Math.max(0, adding) > hard,
  }
}

/** The sentence a person sees when an allowance is used up. */
export function limitText(kindKey, { month = true } = {}) {
  const kind = usageKind(kindKey)
  const what = kind?.label?.toLowerCase() || 'allowance'
  if (kindKey === 'snapshots') {
    return `Your organisation has used all its ${what}. Free up space on the Usage page in Timebars Cloud (delete or archive old snapshots, empty the recycle bin), or contact us for more.`
  }
  return `Your organisation has used this ${month ? "month's" : ''} ${what}. It starts again on the 1st. To get more now, your Administrator can buy more on the Usage page in Timebars Cloud, which also shows who used what.`
    .replace(/\s+/g, ' ')
}

/** The warning at 80 %. */
export function warnText(kindKey, s) {
  const kind = usageKind(kindKey)
  return `Your organisation has used ${s.percent}% of its ${kind?.monthly ? "month's " : ''}${kind?.label?.toLowerCase() || 'allowance'} (${s.used} of ${s.limit}).`
}
