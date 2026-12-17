// GET /api/trend/export — the Trends Excel download (Project trends, Jim 16 Dec 2026). One tenant only
// (lib/trend/access.js): every snapshot is checked against it again before a row is written. Sheets: About,
// Bar history, Project history, Metadata, Snapshots (lib/trend/workbook.js).
// Query: customer_id (global admin only), project (a Project Number: only its rows, from any pubset),
// ids (comma list of snapshot ids), from / to, archived=1 (also the archived snapshots, Jim 17 Dec 2026; never the
// recycle bin).
import ExcelJS from 'exceljs'
import { trendRequest, isoParam } from '@/lib/trend/request'
import { snapshotInTenant } from '@/lib/trend/access'
import { listSnapshots, getSnapshot, TrendStoreError } from '@/lib/trend/store'
import { listArchive, getArchive } from '@/lib/trend/archive'
import { normalizeProjectNumber } from '@/lib/trend/fields'
import { pickProjectSnapshots, usableVersion } from '@/lib/trend/projects'
import { newTrendWorkbook, addSnapshot, aboutRows, cellValue, isDateColumn, MAX_SNAPSHOTS } from '@/lib/trend/workbook'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

const safe = (s) => String(s || '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40)
const WIDE = new Set(['bar_name', 'project_name', 'portfolio_name', 'pubset_name', 'label', 'status_summary', 'wbs_description', 'blocked_reason'])

export async function GET(request) {
  const r = await trendRequest(request)
  if (r.fail) return r.fail
  const { cfg, filter, user, params } = r
  const from = isoParam(params.get('from'))
  const to = isoParam(params.get('to'))
  const wb = newTrendWorkbook()
  const project = normalizeProjectNumber(params.get('project'))
  const includeArchived = params.get('archived') === '1'
  try {
    // the tenant's list is the only source of ids: an id from the browser that is not in it is ignored
    const listed = await listSnapshots(cfg, filter, { projectNumber: project || undefined, from, to })
    if (includeArchived) {
      const inRange = (a) => (!from || String(a.report_date) >= from) && (!to || String(a.report_date) <= to)
      const archived = (await listArchive(cfg, filter, { state: 'archived', projectNumber: project || undefined })).filter(inRange)
      listed.push(...archived.map(a => ({ ...a, archived: true })))
      listed.sort((a, b) => String(b.report_date).localeCompare(String(a.report_date)) || String(b.captured_at).localeCompare(String(a.captured_at)))
    }
    const list = project ? pickProjectSnapshots(listed) : listed.filter(s => usableVersion(s.field_version))
    const wanted = new Set(String(params.get('ids') || '').split(',').map(s => s.trim()).filter(Boolean))
    let picked = wanted.size ? list.filter(s => wanted.has(s.documentId) || s.archived) : list
    if (!picked.length) return Response.json({ error: 'No snapshots to download for that choice' }, { status: 404 })
    if (picked.length > MAX_SNAPSHOTS) {
      wb.skipped.push(`${picked.length - MAX_SNAPSHOTS} older snapshots: past the limit of ${MAX_SNAPSHOTS} per download`)
      picked = picked.slice(0, MAX_SNAPSHOTS)
    }
    // oldest first in the sheets
    for (const s of [...picked].reverse()) {
      const snap = s.archived ? await getArchive(cfg, s.documentId) : await getSnapshot(cfg, s.documentId)
      if (!snapshotInTenant(filter, snap)) continue
      addSnapshot(wb, snap, { project, state: s.archived ? 'archived' : 'live' })
    }
  } catch (e) {
    const status = e instanceof TrendStoreError ? e.status : 500
    return Response.json({ error: e.message || 'The trend store could not be read' }, { status })
  }

  const book = new ExcelJS.Workbook()
  book.created = new Date()
  const about = book.addWorksheet('About')
  about.addRows(aboutRows(wb, {
    madeBy: user?.email, madeAt: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
    tenant: filter.customerId || filter.owner, from, to, project, includeArchived,
  }))
  about.getColumn(1).width = 26
  about.getColumn(2).width = 90
  about.getRow(1).font = { bold: true, size: 14 }

  for (const key of ['bars', 'projects', 'metadata', 'snapshots']) {
    const sh = wb.sheets[key]
    const ws = book.addWorksheet(sh.name, { views: [{ state: 'frozen', ySplit: 1 }] })
    ws.columns = sh.columns.map(c => ({ header: c, key: c, width: WIDE.has(c) ? 36 : Math.max(12, Math.min(28, c.length + 2)) }))
    ws.getRow(1).font = { bold: true }
    for (const c of sh.columns) if (isDateColumn(c)) ws.getColumn(c).numFmt = 'dd-mmm-yyyy'
    if (sh.columns.includes('captured_at')) ws.getColumn('captured_at').numFmt = 'dd-mmm-yyyy hh:mm'
    for (const row of sh.rows) ws.addRow(Object.fromEntries(sh.columns.map(c => [c, cellValue(c, row[c])])))
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sh.columns.length } }
  }

  const buf = await book.xlsx.writeBuffer()
  const file = `Timebars_Trends_${safe(project || filter.customerId || 'mine')}_${from || 'start'}_${to || 'latest'}.xlsx`
  return new Response(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${file}"`,
      'Cache-Control': 'no-store',
    },
  })
}
