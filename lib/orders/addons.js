// Copy of tbwww lib/orders/addons.js (synced 21 Dec 2026). Keep the two the same; only the import paths differ.
// lib/orders/addons.js — monthly add-ons bought with an edition (Jim, 21 Dec 2026; plan "Timebars pricing add-ons
// and marketing: plan v2"). Pure, no Node imports: the pricing table, the product page and the server use it alike.
//
// - Each add-on has a price per seat per month on the Product row (Strapi `addon_*_price`). Empty or 0 = not
//   offered with that edition. T01 editions never offer add-ons, whatever their row says.
// - The order records what was bought: one Boolean per add-on (`addon_*`) and `addons_total` (the add-ons' part of
//   the order, all seats, all months). Seat orders copy their contract's Booleans.
// - Earned Value is built from trend snapshots, so it needs Trend Publishing: picking EV picks Trend too.

export const ADDONS = [
  { key: 'ai', label: 'AI', hint: 'Help, Create and Do', priceField: 'addon_ai_price', orderField: 'addon_ai' },
  { key: 'alerts', label: 'Notifications and Alerts', hint: 'Text, email and Pushover alerts when a project goes red', priceField: 'addon_alerts_price', orderField: 'addon_alerts' },
  { key: 'trend', label: 'Trend Publishing', hint: 'A snapshot of each project at every Publish', priceField: 'addon_trend_price', orderField: 'addon_trend' },
  { key: 'ev', label: 'Earned Value', hint: 'SPI, CPI and a forecast finish from your published plans (needs Trend Publishing)', priceField: 'addon_ev_price', orderField: 'addon_ev', needs: 'trend' },
  { key: 'activity', label: 'Activity Logging', hint: 'Reports on who uses the plans, which reports they run and for how long', priceField: 'addon_activity_price', orderField: 'addon_activity' },
]
export const ADDON_KEYS = ADDONS.map(a => a.key)
export const addonByKey = key => ADDONS.find(a => a.key === key) || null

const cents = n => Math.round(Number(n) * 100) / 100
const isT01 = p => /T01$/i.test(String(p?.product_code || ''))

/** The add-on's price per seat per month on this product, or 0 when it is not offered. */
export function addonPrice(product, key) {
  const a = addonByKey(key)
  if (!a || isT01(product)) return 0
  const n = Number(product?.[a.priceField])
  return Number.isFinite(n) && n > 0 ? cents(n) : 0
}

/** The add-ons this product offers, in table order: [{ key, label, hint, price }]. */
export const offeredAddons = product =>
  ADDONS.filter(a => addonPrice(product, a.key) > 0 && (!a.needs || addonPrice(product, a.needs) > 0))
    .map(a => ({ key: a.key, label: a.label, hint: a.hint, price: addonPrice(product, a.key) }))

/** Picked keys from an array (['ai']) or an object ({ ai: true }); unknown keys dropped, EV adds Trend. */
export function pickedKeys(picked) {
  const list = Array.isArray(picked) ? picked : Object.entries(picked || {}).filter(([, v]) => v).map(([k]) => k)
  const set = new Set(list.map(String).filter(k => ADDON_KEYS.includes(k)))
  for (const a of ADDONS) if (set.has(a.key) && a.needs) set.add(a.needs)
  return ADDON_KEYS.filter(k => set.has(k))
}

/**
 * Checks the picked add-ons against every product of the order (an Enterprise order: each product of the bundle
 * that gets seats). @returns {{ ok: true, keys } | { ok: false, error }}
 */
export function checkAddons(products, picked) {
  const keys = pickedKeys(picked)
  for (const p of products) {
    for (const k of keys) {
      if (!(addonPrice(p, k) > 0)) return { ok: false, error: `${addonByKey(k).label} is not offered with ${p.name}.` }
    }
  }
  return { ok: true, keys }
}

/** The add-ons' price per seat per month for these keys on this product. */
export const addonsMonthlyPerSeat = (product, keys) => cents((keys || []).reduce((t, k) => t + addonPrice(product, k), 0))

/**
 * Stripe lines for the add-ons of one order: one per add-on, `totalMonthly` = price x seats (one month), `qtyMonths`.
 */
export function addonLines(product, keys, { seats = 1, qtyMonths, prefix = '' } = {}) {
  const money = n => `$${cents(n).toFixed(2)}`
  const s = n => `${n} seat${n === 1 ? '' : 's'}`
  return (keys || []).map(k => {
    const price = addonPrice(product, k)
    return {
      addon: k,
      name: `${prefix || product.name}: ${addonByKey(k).label} add-on${seats > 1 ? `, ${s(seats)}` : ''}`,
      description: `${seats > 1 ? `${s(seats)} x ` : ''}${money(price)} a month x ${qtyMonths} month${qtyMonths === 1 ? '' : 's'}`,
      totalMonthly: cents(price * seats),
      qtyMonths,
    }
  })
}

/** The Order fields for these keys: every Boolean (false when not bought) and `addons_total`. */
export function orderAddonFields(keys, addonsTotal = 0) {
  const set = new Set(keys || [])
  return { ...Object.fromEntries(ADDONS.map(a => [a.orderField, set.has(a.key)])), addons_total: cents(addonsTotal) }
}

/** Only the Booleans, to copy from a contract onto its seat orders. */
export const addonFlagsOf = order => Object.fromEntries(ADDONS.map(a => [a.orderField, order?.[a.orderField] === true]))

/** The add-on keys an order bought. */
export const addonsOfOrder = order => ADDONS.filter(a => order?.[a.orderField] === true).map(a => a.key)

/** Labels for display: "AI, Trend Publishing" (or '' when none). */
export const addonLabels = keys => (keys || []).map(k => addonByKey(k)?.label).filter(Boolean).join(', ')

/**
 * The add-ons a person has (plan step 2, Jim 21 Dec 2026): those of their live orders. A team member's seat order
 * carries its contract's add-ons, so this one rule covers buyers and team members. Orders may be Strapi rows
 * ({ attributes }) or flat. `isLive(order)` decides which orders count (active and not past grace).
 */
export function addonsOfLiveOrders(orders, isLive = o => o?.active_status === true) {
  const set = new Set()
  for (const row of orders || []) {
    const o = row?.attributes ? { ...row.attributes, id: row.id } : row
    if (o && isLive(o)) addonsOfOrder(o).forEach(k => set.add(k))
  }
  return ADDON_KEYS.filter(k => set.has(k))
}

/** Does this list of add-on keys include `key`? (Earned Value also needs Trend Publishing.) */
export function hasAddon(keys, key) {
  const a = addonByKey(key)
  if (!a || !Array.isArray(keys) || !keys.includes(key)) return false
  return !a.needs || keys.includes(a.needs)
}
