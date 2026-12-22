// Shared gate for the /api/ai/* routes.
// Order: body size -> per-IP rate limit -> Strapi login -> add-on (when the route names one: 'ai' for every route that
// calls Gemini, 'trend' for trend-capture; Jim 21 Dec 2026, because each of those costs money). All settings come from the server
// environment at request time (see .env.example); nothing here is readable by the browser.
import { createHash } from 'node:crypto'
import { getActiveAddons, addonMissingText, hasAddon } from '@/lib/license/addons'
import { isGlobalAdmin } from '@/lib/activity/globalAdmin'
import { spendAllowance } from '@/lib/usage/server'
import { aiCreditsFor } from '@/lib/usage/rules'
import { startAiCaller } from '@/lib/usage/tokens'

const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d)

// --- CORS ----------------------------------------------------------------------------------
// The app normally reaches this service through its own nginx (/ai/), same origin, so no CORS
// headers are needed. Only origins listed in AI_ALLOWED_ORIGINS (comma separated) get them.
export function corsHeaders(request) {
  const origin = request?.headers?.get('origin')
  const allowed = (process.env.AI_ALLOWED_ORIGINS || '')
    .split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean)
  if (!origin || !allowed.includes(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  }
}

export function optionsResponse(request) {
  return new Response(null, { headers: { Allow: 'GET, POST, OPTIONS', ...corsHeaders(request) } })
}

function deny(request, status, message) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
  })
}

// --- Rate limit (per client IP, in memory, fixed one-minute window) ------------------------
const hits = new Map()

function clientIp(request) {
  const xff = request.headers.get('x-forwarded-for')
  return (xff ? xff.split(',')[0].trim() : request.headers.get('x-real-ip')) || 'unknown'
}

function rateLimited(request) {
  const limit = num(process.env.AI_RATE_LIMIT_PER_MIN, 30)
  const now = Date.now()
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start > 60000) hits.delete(k)
  const ip = clientIp(request)
  let h = hits.get(ip)
  if (!h || now - h.start > 60000) { h = { start: now, count: 0 }; hits.set(ip, h) }
  h.count += 1
  return h.count > limit
}

// --- Strapi login --------------------------------------------------------------------------
// The browser sends the user's Strapi JWT as `Authorization: Bearer`. It is checked against
// GET {STRAPI_URL}/users/me (STRAPI_URL = the same address as the app's API_URL, e.g.
// https://be2.example.com/api). Good tokens are remembered for a minute, keyed by hash.
// AI_REQUIRE_LOGIN=false switches the check off (sites with no Strapi, e.g. air-gapped LAN).
const good = new Map() // token hash -> { until, email, customerId }

// { off: true } (login check switched off), { problem }, or { email, customerId, token, key }.
async function checkLogin(request) {
  if (process.env.AI_REQUIRE_LOGIN === 'false') return { off: true }
  const strapi = (process.env.STRAPI_URL || '').replace(/\/+$/, '')
  if (!strapi) return { problem: { status: 500, message: 'STRAPI_URL is not set on the server (tbhelp/.env.local, written by apply). Set it, or set AI_REQUIRE_LOGIN=false.' } }

  const m = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') || '')
  if (!m) return { problem: { status: 401, message: 'Please log in to the Timebars Cloud to use AI.' } }

  const key = createHash('sha256').update(m[1]).digest('hex')
  const now = Date.now()
  const known = good.get(key)
  if (known && known.until > now) return { email: known.email, customerId: known.customerId, token: m[1], key }

  let email = ''
  let customerId = ''
  try {
    const res = await fetch(`${strapi}/users/me`, {
      headers: { Authorization: `Bearer ${m[1]}` },
      signal: AbortSignal.timeout(5000),
    })
    if (res.status === 401 || res.status === 403) return { problem: { status: 401, message: 'Your login has expired. Please log in again.' } }
    if (!res.ok) return { problem: { status: 503, message: 'Could not check your login right now.' } }
    const me = await res.json().catch(() => ({}))
    email = String(me?.email || '')
    customerId = String(me?.customer_id || '')
  } catch {
    return { problem: { status: 503, message: 'Could not check your login right now.' } }
  }
  if (good.size > 5000) good.clear()
  good.set(key, { until: now + 60000, email, customerId })
  return { email, customerId, token: m[1], key }
}

// --- Add-ons (lib/orders/addons.js): the user's live orders, read with their own login, kept for a minute ----------
const addonCache = new Map() // token hash -> { until, addons }

async function addonProblem(login, addon) {
  if (isGlobalAdmin(login.email)) return null
  const now = Date.now()
  let hit = addonCache.get(login.key)
  if (!hit || hit.until <= now) {
    const addons = login.email ? await getActiveAddons(login.email, login.token, process.env.STRAPI_URL) : []
    if (addons === null) return { status: 503, message: 'Could not check your subscription right now.' }
    if (addonCache.size > 5000) addonCache.clear()
    hit = { until: now + 60000, addons }
    addonCache.set(login.key, hit)
  }
  return hasAddon(hit.addons, addon) ? null : { status: 403, message: addonMissingText(addon), addonMissing: addon }
}

// The route's name, e.g. 'create-wbs' from /api/ai/create-wbs: it sets how many AI credits the call uses.
const routeOf = (request) => {
  try { return new URL(request.url).pathname.replace(/\/+$/, '').split('/').pop() } catch { return '' }
}

// Returns a Response to send back when the request must stop, or null to carry on.
// { addon }: the add-on the route needs ('ai', 'trend'); skipped when the login check is off (air-gapped sites).
// addon 'ai' also uses the organisation's AI credits (lib/usage, Jim 21 Dec 2026): 429 when they are used up.
// A credit is counted when the call is let through, before Gemini answers.
export async function guard(request, { addon = null } = {}) {
  const caller = startAiCaller(routeOf(request)) // before the first await: see lib/usage/tokens.js
  const maxBytes = num(process.env.AI_MAX_BODY_BYTES, 10 * 1024 * 1024)
  if (Number(request.headers.get('content-length') || 0) > maxBytes) return deny(request, 413, 'Request too large.')
  if (rateLimited(request)) return deny(request, 429, 'Too many requests. Please wait a minute.')
  const login = await checkLogin(request)
  if (login.problem) return deny(request, login.problem.status, login.problem.message)
  if (!login.off) Object.assign(caller, { customerId: login.customerId, email: login.email })
  if (addon && !login.off) {
    const problem = await addonProblem(login, addon)
    if (problem) return deny(request, problem.status, problem.message)
    if (addon === 'ai') {
      const use = await spendAllowance('ai', { customerId: login.customerId, email: login.email }, aiCreditsFor(routeOf(request)))
      if (!use.ok) return deny(request, use.status, use.message)
    }
  }
  return null
}
