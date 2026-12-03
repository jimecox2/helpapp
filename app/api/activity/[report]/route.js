// app/api/activity/[report]/route.js — the Activity pages' data: reads tbactivity's read API (ACTIVITY_URL,
// ACTIVITY_INGEST_KEY, server only) with the caller's tenant rule from lib/activity/access.js.
import { NextResponse } from 'next/server'
import { getActivityCaller, readQuery } from '@/lib/activity/access'

const REPORTS = new Set(['accounts', 'events', 'pages', 'functions'])
export const dynamic = 'force-dynamic'

export async function GET(request, { params }) {
  const report = params?.report
  if (!REPORTS.has(report)) return NextResponse.json({ error: 'No such report' }, { status: 404 })
  const { session, access } = await getActivityCaller()
  if (!session) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  if (!access) return NextResponse.json({ error: 'Activity logs are for Administrators and Project Managers' }, { status: 403 })
  const base = process.env.ACTIVITY_URL
  const key = process.env.ACTIVITY_INGEST_KEY
  if (!base || !key) return NextResponse.json({ error: 'Activity logging is not set up on this server (ACTIVITY_URL)' }, { status: 503 })

  const filters = Object.fromEntries(new URL(request.url).searchParams)
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}/read/${report}?${readQuery(access, filters)}`, {
      headers: { 'X-Activity-Key': key }, cache: 'no-store', signal: AbortSignal.timeout(15000),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return NextResponse.json({ error: body.error || `Activity service answered ${res.status}` }, { status: res.status === 400 ? 400 : 502 })
    return NextResponse.json({ rows: body.rows || [], all: access.scope === 'all' })
  } catch (e) {
    return NextResponse.json({ error: 'The activity service is not reachable right now' }, { status: 503 })
  }
}
