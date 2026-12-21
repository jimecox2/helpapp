// GET /api/ai/usage — the Timebars app (tbrunp scripts/ai/aiAuth.js, at /ai/usage) asks how much of the organisation's
// allowances is used, to warn at 80 % (plan step 4, Jim 21 Dec 2026). Authorization: Bearer <the user's Strapi login>.
// Answers { meters: [{ key, label, used, limit, percent, warn, full }], warning } — no people, no counts of others.
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { API_URL } from '@/config/site'
import { orgUsageSummary } from '@/lib/usage/server'
import { warnText } from '@/lib/usage/rules'

export const dynamic = 'force-dynamic'

const json = (request, data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders(request), 'Content-Type': 'application/json', 'Cache-Control': 'no-store, private' },
})

export async function OPTIONS(request) {
  return optionsResponse(request)
}

export async function GET(request) {
  const denied = await guard(request)
  if (denied) return denied
  if (process.env.AI_REQUIRE_LOGIN === 'false') return json(request, { meters: [], warning: null })
  const jwt = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  let user = null
  try {
    const res = await fetch(`${(process.env.STRAPI_URL || API_URL).replace(/\/+$/, '')}/users/me`, {
      headers: { Authorization: `Bearer ${jwt}` }, cache: 'no-store', signal: AbortSignal.timeout(5000),
    })
    if (res.ok) user = await res.json()
  } catch { /* answered below */ }
  if (!user?.email) return json(request, { error: 'Could not check your login right now.' }, 503)
  const summary = await orgUsageSummary({ customerId: user.customer_id, email: user.email })
  const meters = summary.meters.filter(m => m.allowance && m.known)
    .map(({ key, label, used, limit, percent, warn, full }) => ({ key, label, used, limit, percent, warn, full }))
  const top = meters.filter(m => m.warn).sort((a, b) => b.percent - a.percent)[0]
  return json(request, { meters, warning: top ? `${warnText(top.key, top)} See Usage in Timebars Cloud.` : null })
}
