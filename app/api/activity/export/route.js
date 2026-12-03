// app/api/activity/export/route.js — Excel download of raw activity events for a date range (Jim, 3 Dec 2026).
// Same tenant rule as the reports: a tenant's people get only their own Customer ID; GLOBAL_ADMIN gets every
// tenant (or one, with customer_id). Up to 100 000 rows; the sheet says so when the range had more.
import ExcelJS from 'exceljs'
import { getActivityCaller, readQuery } from '@/lib/activity/access'

export const dynamic = 'force-dynamic'
const MAX_ROWS = 100000

const COLUMNS = [
  ['When (UTC)', 'ts', 22], ['App', 'app', 8], ['Product', 'product', 8], ['Host', 'host', 24], ['Event', 'event', 14],
  ['Email', 'email', 30], ['Customer ID', 'customer_id', 16], ['Role', 'primary_role', 16], ['User ID', 'user_id', 10],
  ['Page / view', 'path', 40], ['Time on page (s)', 'duration_ms', 14], ['Details', 'props', 40], ['Browser', 'ua', 18],
]

const cell = (r, k) => {
  const v = r[k]
  if (v === null || v === undefined) return ''
  if (k === 'ts') return new Date(v)
  if (k === 'duration_ms') return Math.round(Number(v) / 100) / 10
  if (k === 'props') return Object.entries(v).map(([a, b]) => `${a}: ${b}`).join(', ')
  return v
}

export async function GET(request) {
  const { session, access } = await getActivityCaller()
  if (!session) return Response.json({ error: 'Sign in first' }, { status: 401 })
  if (!access) return Response.json({ error: 'Activity logs are for Administrators and Project Managers' }, { status: 403 })
  const base = process.env.ACTIVITY_URL
  const key = process.env.ACTIVITY_INGEST_KEY
  if (!base || !key) return Response.json({ error: 'Activity logging is not set up on this server (ACTIVITY_URL)' }, { status: 503 })

  const filters = Object.fromEntries(new URL(request.url).searchParams)
  const q = readQuery(access, { ...filters, limit: String(MAX_ROWS + 1), offset: '' })
  let rows
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}/read/export?${q}`, {
      headers: { 'X-Activity-Key': key }, cache: 'no-store', signal: AbortSignal.timeout(60000),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return Response.json({ error: body.error || `Activity service answered ${res.status}` }, { status: res.status === 400 ? 400 : 502 })
    rows = body.rows || []
  } catch (e) {
    return Response.json({ error: 'The activity service is not reachable right now' }, { status: 503 })
  }
  const more = rows.length > MAX_ROWS
  if (more) rows = rows.slice(0, MAX_ROWS)

  const wb = new ExcelJS.Workbook()
  wb.created = new Date()
  const ws = wb.addWorksheet('Events', { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = COLUMNS.map(([header, key, width]) => ({ header, key, width }))
  ws.getRow(1).font = { bold: true }
  ws.getColumn('ts').numFmt = 'yyyy-mm-dd hh:mm:ss'
  for (const r of rows) ws.addRow(Object.fromEntries(COLUMNS.map(([, k]) => [k, cell(r, k)])))
  ws.autoFilter = { from: 'A1', to: { row: 1, column: COLUMNS.length } }
  const info = wb.addWorksheet('About')
  info.addRows([
    ['Activity events'],
    ['From', filters.fromDay || filters.from || ''], ['To (included)', filters.toDay || filters.to || ''],
    ['Organisation', access.scope === 'all' ? (filters.customer_id || 'All organisations') : access.customerId],
    ['Rows', rows.length],
    ...(more ? [[`The range has more than ${MAX_ROWS} events; only the first ${MAX_ROWS} are here. Pick a shorter range.`]] : []),
  ])

  const buf = await wb.xlsx.writeBuffer()
  const day = (v) => String(v || '').slice(0, 10) || 'all'
  const name = `activity_${access.scope === 'all' ? (filters.customer_id || 'all') : access.customerId}_${day(filters.fromDay || filters.from)}_${day(filters.toDay || filters.to)}.xlsx`
    .replace(/[^A-Za-z0-9_.-]/g, '_')
  return new Response(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
    },
  })
}
