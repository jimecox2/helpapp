// lib/activity/status.js — server only. Is activity being recorded at all? (Jim, 30 Dec 2026: a Strapi read token without
// Order: find stopped all logging and nothing said so.) Asks tbactivity GET /status; shown to staff on /admin/activity.

/** Pure: tbactivity's answer -> { level: 'error' | 'warning' | 'ok', text }, or null when there is nothing to say. */
export function statusMessage(list) {
  if (!list) return null
  const why = list.error ? ` (${list.error})` : ''
  switch (list.check) {
    case 'failed':
      return { level: 'error', text: `Nothing is being recorded, for any organisation: the activity service cannot read the list of organisations with the Activity Logging add-on from Strapi${why}. `
        + 'In Strapi, open Settings, API Tokens, the read-only activity token, and tick Order: find as well as User: find and findOne. Recording starts again by itself.' }
    case 'stale':
      return { level: 'warning', text: `The list of organisations with the Activity Logging add-on cannot be refreshed${why}. Recording goes on with the last list; new purchases are not picked up.` }
    case 'off':
      return { level: 'warning', text: 'STRAPI_READ_TOKEN is not set on the activity service: every signed-in user is recorded, and new accounts are not listed.' }
    case 'ok':
      return { level: list.organisations ? 'ok' : 'warning', text: `Recording is on for ${list.organisations} organisation${list.organisations === 1 ? '' : 's'} with the Activity Logging add-on. Users of any other organisation appear under Accounts, but what they do is not recorded.` }
    default:
      return null
  }
}

export async function getActivityStatus() {
  const base = process.env.ACTIVITY_URL
  const key = process.env.ACTIVITY_INGEST_KEY
  if (!base || !key) return { level: 'error', text: 'Activity logging is not set up on this server (ACTIVITY_URL, ACTIVITY_INGEST_KEY).' }
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}/status`, {
      headers: { 'X-Activity-Key': key }, cache: 'no-store', signal: AbortSignal.timeout(5000),
    })
    if (res.status === 401) return { level: 'error', text: 'Nothing from the website or Timebars Cloud is being recorded: ACTIVITY_INGEST_KEY here is not the same as the activity service\'s.' }
    if (!res.ok) return null // an older tbactivity has no /status
    return statusMessage((await res.json()).addon_list)
  } catch {
    return { level: 'error', text: 'The activity service is not reachable, so nothing is being recorded right now.' }
  }
}
