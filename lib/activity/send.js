// lib/activity/send.js — server only. Sends activity events to tbactivity (POST /ingest) over tbnet.
// Same file in tbwww and helpapp. Never awaited by a page: a slow or missing tbactivity must not slow a
// sign-in or a page. ACTIVITY_URL empty = activity logging off. Events are dropped on any error (by design).

const TIMEOUT_MS = 2000

/** The user as the server knows it (NextAuth token or session user). */
export function activityUser(u) {
  if (!u) return null
  const userId = u.id ?? u.user_id ?? null
  const email = u.email ?? null
  if (!userId && !email) return null
  return {
    user_id: userId != null ? String(userId) : null,
    email: email ? String(email).toLowerCase() : null,
    customer_id: u.customer_id ?? null,
    primary_role: u.primary_role ?? null,
  }
}

/** Request details kept with an event: the client IP (hashed by tbactivity) and the user agent. */
export function requestInfo(headers) {
  if (!headers?.get) return {}
  const ip = (headers.get('x-forwarded-for') || '').split(',')[0].trim() || headers.get('x-real-ip') || ''
  return { ip, ua: headers.get('user-agent') || '', host: headers.get('x-forwarded-host') || headers.get('host') || '' }
}

/**
 * Fire and forget. events: [{ event, path?, title?, duration_ms?, props?, client_ts? }]
 * user: activityUser(...). app: 'www' | 'cloud'. info: requestInfo(headers).
 * Returns a promise that never rejects (resolves to the number stored, or 0).
 */
export function sendActivity(app, events, user, info = {}) {
  const base = process.env.ACTIVITY_URL
  const key = process.env.ACTIVITY_INGEST_KEY
  if (!base || !key || !user || !Array.isArray(events) || !events.length) return Promise.resolve(0)
  const body = JSON.stringify({
    events: events.slice(0, 50).map((e) => ({
      ...e, app, user, ip: info.ip || undefined, ua: info.ua || undefined, host: e.host || info.host || undefined,
    })),
  })
  return fetch(`${base.replace(/\/+$/, '')}/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Activity-Key': key },
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  })
    .then((r) => (r.ok ? r.json().then((j) => j.stored || 0) : 0))
    .catch(() => 0)
}

/** NextAuth helpers: a successful sign-in, a refused one, a sign-out. All fire and forget. */
async function headersNow() {
  try { const { headers } = await import('next/headers'); return headers() } catch { return null }
}

export async function logSignIn(app, token, account) {
  const user = activityUser({ id: token?.id, email: token?.email, customer_id: token?.customer_id, primary_role: token?.primary_role })
  sendActivity(app, [{ event: 'login', props: { provider: account?.provider || 'credentials' } }], user, requestInfo(await headersNow()))
}

export function logSignInFailed(app, email, request, reason) {
  const user = activityUser({ email })
  sendActivity(app, [{ event: 'login_failed', props: { reason: String(reason || '').slice(0, 80) } }], user, requestInfo(request?.headers))
}

export async function logSignOut(app, token) {
  const user = activityUser({ id: token?.id, email: token?.email, customer_id: token?.customer_id, primary_role: token?.primary_role })
  sendActivity(app, [{ event: 'logout' }], user, requestInfo(await headersNow()))
}
