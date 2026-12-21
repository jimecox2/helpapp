// Add-ons a signed-in person has (plan step 2, Jim 21 Dec 2026). Read from their live orders with their own JWT:
// own licences and company seat orders (a seat carries its contract's add-ons). Pure rule: lib/orders/addons.js.
// Server only.
//
// Who is never limited: GLOBAL_ADMIN staff (Timebars Ltd. support). Air-gapped sites run with AI_REQUIRE_LOGIN=false
// and no orders, so the AI routes skip the check there (lib/ai/guard.js).

import { API_URL } from '@/config/site'
import { ADDONS, addonsOfLiveOrders, hasAddon, addonByKey } from '@/lib/orders/addons'
import { isExpiredPastGrace } from './expiry'
import { isGlobalAdmin } from '@/lib/activity/globalAdmin'

export { hasAddon, addonByKey } from '@/lib/orders/addons'

const FIELDS = ['active_status', 'expires_on', ...ADDONS.map(a => a.orderField)]
  .map((f, i) => `fields[${i}]=${f}`).join('&')

const isLive = o => o.active_status === true && !isExpiredPastGrace(o.expires_on)

/**
 * The add-on keys of a person's live orders, e.g. ['ai', 'trend']. null when Strapi cannot be read.
 * `base` defaults to API_URL (the AI guard passes STRAPI_URL).
 */
export async function getActiveAddons(email, jwt, base = API_URL) {
  try {
    const url = `${String(base).replace(/\/+$/, '')}/orders?filters[owner][$eq]=${encodeURIComponent(email)}`
      + `&filters[active_status][$eq]=true&${FIELDS}&pagination[pageSize]=100`
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${jwt}`, 'Strapi-Response-Format': 'v4' },
      cache: 'no-store', signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) {
      console.error('getActiveAddons: Strapi', res.status)
      return null
    }
    return addonsOfLiveOrders((await res.json()).data || [], isLive)
  } catch (e) {
    console.error('getActiveAddons:', e.message)
    return null
  }
}

/** The add-ons the session's user may use: every one for GLOBAL_ADMIN staff, else their orders'. */
export async function addonsForSession(session) {
  const email = session?.user?.email
  if (!email || !session?.jwt) return []
  if (isGlobalAdmin(email)) return ADDONS.map(a => a.key)
  return (await getActiveAddons(email, session.jwt)) || []
}

/** True when the session's user has the add-on (read fresh from Strapi, so a purchase counts on the next page). */
export async function sessionHasAddon(session, key) {
  return hasAddon(await addonsForSession(session), key)
}

/** The sentence a page or route shows when the add-on is missing. */
export const addonMissingText = key =>
  `${addonByKey(key)?.label || 'This feature'} is an add-on. Add it to your subscription on My Orders (Renew) or the pricing page.`

/** For a route with a login but no session (the app's calls): GLOBAL_ADMIN, or the add-on on their live orders. */
export async function userHasAddon(email, jwt, key, base = API_URL) {
  if (isGlobalAdmin(email)) return true
  const addons = await getActiveAddons(email, jwt, base)
  return addons !== null && hasAddon(addons, key)
}
