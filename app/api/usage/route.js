// /api/usage — the Usage page's data (plan step 4, Jim 21 Dec 2026). Rules: lib/usage/rules.js, reads: lib/usage/server.js.
//   GET                         the caller's organisation: meters (+ people for an Administrator / Project Manager)
//   GET ?scope=all&month=       GLOBAL_ADMIN: every organisation's counters this month, and what the AI calls cost (tokens)
//   GET ?customer_id=           GLOBAL_ADMIN: one organisation, as its Administrator sees it
//   POST { customer_id, kind, extra, note, month? }   GLOBAL_ADMIN: extra allowance for that month (0 removes it)
// The tenant is set here from Strapi, never taken from the browser (only GLOBAL_ADMIN may name one).
import { getActivityCaller } from '@/lib/activity/access'
import { isGlobalAdmin } from '@/lib/activity/globalAdmin'
import { isAdminRole, isProjectManagerRole } from '@/lib/auth/roles'
import { orgUsageSummary, readAllUsage, readAiCalls, setUsageExtra } from '@/lib/usage/server'
import { USAGE_KINDS } from '@/lib/usage/rules'
import { aiCostSummary } from '@/lib/usage/aiCost'

export const dynamic = 'force-dynamic'

const monthParam = (v) => (/^\d{4}-\d{2}$/.test(String(v || '')) ? String(v) : undefined)
const seesPeople = (user) => isGlobalAdmin(user?.email) || isAdminRole(user?.primary_role) || isProjectManagerRole(user?.primary_role)

export async function GET(request) {
  const { session, user } = await getActivityCaller()
  if (!session) return Response.json({ error: 'Please sign in again.' }, { status: 401 })
  if (!user) return Response.json({ error: 'Could not check your login right now.' }, { status: 503 })
  const q = new URL(request.url).searchParams
  const month = monthParam(q.get('month'))
  const global = isGlobalAdmin(user.email)
  if (global && q.get('scope') === 'all') {
    const [all, calls] = await Promise.all([readAllUsage(month), readAiCalls(month)])
    if (!all) return Response.json({ error: 'The usage counters (tbactivity) could not be read. Is ACTIVITY_URL set?' }, { status: 503 })
    return Response.json({ ...all, aiCost: calls ? aiCostSummary(calls.rows) : null })
  }
  const customerId = global && q.get('customer_id') ? String(q.get('customer_id')).trim().slice(0, 40) : user.customer_id
  if (!customerId) return Response.json({ error: 'Your account has no Customer ID yet.' }, { status: 409 })
  const summary = await orgUsageSummary({ customerId, email: global && q.get('customer_id') ? '' : user.email }, month)
  if (!seesPeople(user)) summary.people = []
  return Response.json(summary)
}

export async function POST(request) {
  const { session, user } = await getActivityCaller()
  if (!session) return Response.json({ error: 'Please sign in again.' }, { status: 401 })
  if (!isGlobalAdmin(user?.email)) return Response.json({ error: 'Only Timebars Ltd. staff can give extra allowance.' }, { status: 403 })
  let body = {}
  try { body = await request.json() } catch { /* empty */ }
  const kind = String(body.kind || '')
  if (!USAGE_KINDS.some(k => k.key === kind)) return Response.json({ error: 'Which allowance? kind is missing.' }, { status: 400 })
  const customer = String(body.customer_id || '').trim().slice(0, 40)
  if (!customer) return Response.json({ error: 'Which organisation? customer_id is missing.' }, { status: 400 })
  const saved = await setUsageExtra({
    customer_id: customer, kind, month: monthParam(body.month), extra: Math.max(0, Number.parseInt(body.extra, 10) || 0),
    note: String(body.note || '').slice(0, 300), set_by: user.email,
  })
  if (!saved) return Response.json({ error: 'The usage counters (tbactivity) could not be written.' }, { status: 503 })
  console.log(`usage: extra ${saved.extra} ${saved.kind} for ${saved.customer_id} ${saved.month} by ${user.email}`)
  return Response.json(saved)
}
