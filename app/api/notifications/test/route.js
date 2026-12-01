// app/api/notifications/test/route.js
// POST { channel: 'sms'|'email'|'push', to } — Administrator only (Notification Setup page).
// Sends one short test message through one channel, to check the provider keys work.
import { NextResponse } from 'next/server'
import { getNotificationCaller } from '@/lib/notifications/access'
import { sendSms, sendEmail, sendPush } from '@/lib/notifications/providers'
import { shortAlert, longAlert, alertTitle } from '@/lib/notifications/deliver'
import { FRONTEND_URL } from '@/config/site'

export const dynamic = 'force-dynamic'

export async function POST(request) {
  const caller = await getNotificationCaller()
  if (!caller.jwt) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })
  if (!caller.isAdmin) return NextResponse.json({ error: 'Only an Administrator can send a test.' }, { status: 403 })

  let body = {}
  try { body = await request.json() } catch { /* empty body */ }
  const channel = String(body.channel || '')
  const to = String(body.to || '').trim()
  const who = { manager_name: caller.user.username || caller.user.email }
  const url = `${FRONTEND_URL}/admin/notifications`

  try {
    let r
    if (channel === 'sms') r = await sendSms(to, shortAlert(who, [], { test: true }))
    else if (channel === 'email') r = await sendEmail(to, alertTitle([], { test: true }), longAlert(who, [], { test: true, url }))
    else if (channel === 'push') r = await sendPush(to, { title: alertTitle([], { test: true }), message: longAlert(who, [], { test: true }), url, urlTitle: 'Project Alerts' })
    else return NextResponse.json({ error: 'Pick sms, email or push.' }, { status: 400 })
    return NextResponse.json({ ok: true, provider: r.provider })
  } catch (e) {
    // 200, not 502: a proxy (Cloudflare) replaces a 502 with its own page and the provider's reason is lost.
    return NextResponse.json({ ok: false, error: e.message })
  }
}
