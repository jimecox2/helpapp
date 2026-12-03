// app/api/activity/clear/route.js — clear activity logs (Jim, 3 Dec 2026), e.g. before and after user acceptance
// testing. GLOBAL_ADMIN only (checked again here from Strapi). Body { customerId } clears that organisation's events,
// { all: true } clears every event. Accounts stay listed (they mirror Strapi). Cannot be undone.
import { NextResponse } from 'next/server'
import { getActivityCaller } from '@/lib/activity/access'

export const dynamic = 'force-dynamic'

export async function POST(request) {
  const { session, user, access } = await getActivityCaller()
  if (!session) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  if (access?.scope !== 'all') return NextResponse.json({ error: 'Only a Global Admin can clear activity logs' }, { status: 403 })
  const base = process.env.ACTIVITY_URL
  const key = process.env.ACTIVITY_INGEST_KEY
  if (!base || !key) return NextResponse.json({ error: 'Activity logging is not set up on this server (ACTIVITY_URL)' }, { status: 503 })

  const body = await request.json().catch(() => ({}))
  const customerId = String(body?.customerId || '').trim().slice(0, 40)
  if (!customerId && body?.all !== true) return NextResponse.json({ error: 'Give a Customer ID, or choose all' }, { status: 400 })
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}/clear`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Activity-Key': key },
      body: JSON.stringify(customerId ? { customer_id: customerId } : { scope: 'all' }),
      cache: 'no-store', signal: AbortSignal.timeout(60000),
    })
    const out = await res.json().catch(() => ({}))
    if (!res.ok) return NextResponse.json({ error: out.error || `Activity service answered ${res.status}` }, { status: 502 })
    console.log(`activity: ${user?.email} cleared ${out.deleted} events (${customerId || 'all'})`)
    return NextResponse.json({ deleted: out.deleted ?? 0, customerId: customerId || null })
  } catch (e) {
    return NextResponse.json({ error: 'The activity service is not reachable right now' }, { status: 503 })
  }
}
