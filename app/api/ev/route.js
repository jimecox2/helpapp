// app/api/ev/route.js — the browser's activity events (components/ActivityTracker.jsx) for this site.
// Same file in tbwww and helpapp, except APP. Signed-in users only: the user is taken from the session,
// never from the body. Only page and error events are accepted here; logins are sent by app/auth/auth.js.
import { auth } from '@/auth/auth'
import { sendActivity, activityUser, requestInfo } from '@/lib/activity/send'

const APP = 'cloud'
const BROWSER_EVENTS = new Set(['page_view', 'page_time', 'error'])
const MAX_BODY = 32 * 1024

export const dynamic = 'force-dynamic'

export async function POST(request) {
  const session = await auth()
  const user = activityUser(session?.user)
  if (!user) return new Response(null, { status: 204 })
  const text = await request.text()
  if (text.length > MAX_BODY) return new Response(null, { status: 413 })
  let body
  try { body = JSON.parse(text || '{}') } catch { return new Response(null, { status: 400 }) }
  const raw = Array.isArray(body?.events) ? body.events : []
  const events = raw.filter((e) => e && BROWSER_EVENTS.has(e.event)).slice(0, 50).map((e) => ({
    event: e.event, path: e.path, title: e.title, duration_ms: e.duration_ms,
    client_ts: e.client_ts, session_id: e.session_id, props: e.props,
  }))
  if (events.length) await sendActivity(APP, events, user, requestInfo(request.headers))
  return new Response(null, { status: 204 })
}
