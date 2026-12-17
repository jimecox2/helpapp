// GET /api/trend/ev — Earned Value of one Project from its trend snapshots (Jim, 16 Dec 2026).
// A Project is picked by its Project Number (field version 4): its snapshots come from whatever pubset it was
// published through. One tenant only (lib/trend/access.js): the snapshots are listed with the tenant filter and each
// is checked again. The product (and so the units) comes from the caller's licence (lib/trend/earnedValue.js evProduct).
// No live point: each point is a snapshot at its report date (the pubset's apStatusDate when captured).
// Query: customer_id (global admin only), project (a Project Number; default the first),
//        format=xlsx&unit=hours|cost for the Excel download of the table.
import ExcelJS from 'exceljs'
import { trendRequest } from '@/lib/trend/request'
import { snapshotInTenant } from '@/lib/trend/access'
import { listSnapshots, getSnapshot, TrendStoreError } from '@/lib/trend/store'
import { listArchive } from '@/lib/trend/archive'
import { normalizeProjectNumber } from '@/lib/trend/fields'
import { projectsOfList, pickProjectSnapshots, usableVersion } from '@/lib/trend/projects'
import { getActiveProductCodes } from '@/lib/license/tier'
import {
  earnedValueReport, evProduct, productsFromCodes, UNITS_OF, EV_COLUMNS, rateIndex, fmtDate, INDEX_GREEN, INDEX_RED,
} from '@/lib/trend/earnedValue'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

const MAX_EV_SNAPSHOTS = 200

const safe = (s) => String(s || '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40)

/** How many of the Project's snapshots sit in the archive or the recycle bin (a gap in the chart). Never fails the report. */
async function missingOf(cfg, filter, number) {
  try {
    const rows = await listArchive(cfg, filter, { projectNumber: number, max: 500 })
    return { archived: rows.filter(s => s.state === 'archived').length, deleted: rows.filter(s => s.state === 'deleted').length }
  } catch {
    return { archived: 0, deleted: 0 }
  }
}

async function loadAll(cfg, filter, list) {
  const out = []
  for (let i = 0; i < list.length; i += 4) {
    const got = await Promise.all(list.slice(i, i + 4).map(s => getSnapshot(cfg, s.documentId)))
    for (const snap of got) if (snap && snapshotInTenant(filter, snap) && usableVersion(snap.field_version)) out.push(snap)
  }
  return out
}

export async function GET(request) {
  const r = await trendRequest(request)
  if (r.fail) return r.fail
  const { cfg, filter, user, params, jwt } = r

  let snapshots
  let older = 0
  let projects
  let project
  try {
    projects = projectsOfList(await listSnapshots(cfg, filter, { max: 2000 }))
    if (!projects.length) {
      return Response.json({ error: 'No Project has trend snapshots yet. Give the Project a Project Number, tick Trend on its pubset, publish and capture.' }, { status: 404 })
    }
    const wanted = normalizeProjectNumber(params.get('project'))
    project = projects.find(p => p.number === wanted) || projects[0]
    const list = pickProjectSnapshots(await listSnapshots(cfg, filter, { projectNumber: project.number }))
    older = Math.max(0, list.length - MAX_EV_SNAPSHOTS)
    snapshots = await loadAll(cfg, filter, list.slice(0, MAX_EV_SNAPSHOTS))
  } catch (e) {
    const status = e instanceof TrendStoreError ? e.status : 500
    return Response.json({ error: e.message || 'The trend store could not be read' }, { status })
  }
  if (!snapshots.length) return Response.json({ error: 'That Project has no snapshots you can see' }, { status: 404 })

  const newest = [...snapshots].sort((a, b) => String(b.report_date).localeCompare(String(a.report_date)))[0]
  const codes = user?.email && jwt ? await getActiveProductCodes(user.email, jwt) : null
  const product = evProduct(productsFromCodes(codes || []), newest.source_product)
  const units = UNITS_OF[product]
  const runAt = new Date().toISOString()
  const pubsets = [...new Set(snapshots.map(s => s.pubset_name).filter(Boolean))]

  if (params.get('format') === 'xlsx') {
    const unit = units.includes(params.get('unit')) ? params.get('unit') : units[0]
    const rep = earnedValueReport(snapshots, project.number, unit)
    return excel({ rep, unit, product, pubsets, project, runAt, by: user?.email, older })
  }

  const series = {}
  for (const u of units) series[u] = earnedValueReport(snapshots, project.number, u)
  const missing = await missingOf(cfg, filter, project.number)
  return Response.json({ product, units, pubsets, projects, project, runAt, snapshots: snapshots.length, older, missing, series })
}

const FILL = { Green: 'FF22C55E', Yellow: 'FFEAB308', Red: 'FFEF4444' }

async function excel({ rep, unit, product, pubsets, project, runAt, by, older }) {
  const book = new ExcelJS.Workbook()
  book.created = new Date()
  const sh = book.addWorksheet('Earned Value')
  sh.columns = EV_COLUMNS.map(([key, heading, kind]) => ({
    key, header: heading, width: kind === 'text' ? 22 : kind === 'date' ? 14 : 12,
    style: kind === 'date' ? { numFmt: 'dd-mmm-yyyy' } : kind === 'index' ? { numFmt: '0.00' } : kind === 'amount' ? { numFmt: '#,##0.00' } : {},
  }))
  sh.getRow(1).font = { bold: true }
  sh.views = [{ state: 'frozen', ySplit: 1 }]
  for (const row of rep.rows) {
    const values = {}
    for (const [key, , kind] of EV_COLUMNS) {
      const v = row[key]
      values[key] = v === null || v === undefined || v === '' ? null
        : kind === 'date' ? new Date(`${v}T00:00:00Z`) : v
    }
    if (row.noBaseline) values.label = `${row.label ? `${row.label} - ` : ''}no baseline`
    const added = sh.addRow(values)
    for (const key of ['spi', 'cpi', 'spit']) {
      const colour = rateIndex(row[key])
      if (colour) added.getCell(key).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FILL[colour] } }
    }
  }
  if (rep.history.length || rep.changes.length) {
    const hs = book.addWorksheet('Baselines')
    hs.columns = [
      { key: 'what', header: 'What', width: 26 }, { key: 'slot', header: 'Slot', width: 8 },
      { key: 'date', header: 'Set on', width: 14, style: { numFmt: 'dd-mmm-yyyy' } }, { key: 'by', header: 'Set by', width: 26 },
      { key: 'note', header: 'Note', width: 50 }, { key: 'finish', header: 'Baseline finish', width: 15, style: { numFmt: 'dd-mmm-yyyy' } },
      { key: 'bac', header: unit === 'cost' ? 'BAC (cost)' : 'BAC (hours)', width: 14, style: { numFmt: '#,##0.00' } },
    ]
    hs.getRow(1).font = { bold: true }
    const d = (v) => (v ? new Date(`${v}T00:00:00Z`) : null)
    for (const h of rep.history) {
      hs.addRow({ what: h.slot === 1 ? 'Baseline in effect (BL01)' : `Earlier baseline (BL${String(h.slot).padStart(2, '0')})`,
        slot: h.slot, date: d(h.taken_on), by: h.taken_by, note: h.note, finish: d(h.finish), bac: h.bac })
    }
    for (const c of rep.changes) {
      hs.addRow({ what: c.notCaptured ? 'Change (between captures)' : 'Change seen in the snapshots', slot: c.slot ?? null,
        date: d(c.date), by: c.by, note: c.date ? c.note : `${c.note ? `${c.note} - ` : ''}between ${fmtDate(c.between?.[0])} and ${fmtDate(c.between?.[1])}`,
        finish: d(c.finishAfter), bac: c.bacAfter })
    }
  }
  const about = book.addWorksheet('About')
  about.addRows([
    ['Timebars Earned Value', ''],
    ['Project', `${project.number} · ${project.name || ''}`],
    ['Published through', pubsets.join(', ')],
    ['Product', product],
    ['Unit', unit === 'cost' ? 'Cost' : 'Hours'],
    ['Run on', `${runAt.replace('T', ' ').slice(0, 16)} UTC${by ? `, by ${by}` : ''}`],
    ['Summary', rep.summary || (rep.noBaseline ? 'No baseline: take a baseline (BL01) to see Earned Value.' : '')],
    ['Finish', rep.finishSource === 'milestone' && rep.finishMilestone
      ? `From the Project Finish milestone "${rep.finishMilestone.name}": its baseline date is the planned finish, its current date the forecast finish.`
      : rep.finishWarning || "From the Project bar's own dates."],
    ['Report Date', 'The status date of the pubset when the snapshot was captured (apStatusDate in its admin panel).'],
    ['Colours', `SPI, SPI(t) and CPI: Green ${INDEX_GREEN.toFixed(2)} and over, Yellow ${INDEX_RED.toFixed(2)} to ${INDEX_GREEN.toFixed(2)}, Red under ${INDEX_RED.toFixed(2)}.`],
    ['Actuals', 'Actual hours and cost are calculated by the scheduling engine from the report date, not booked from timesheets: CPI shows the forecast against the baseline.'],
    ['How it is made', "BAC, EV and AC come from the Project row (rolled up in the app): BAC = its baseline, EV = BAC x its % complete, AC = its actuals. The PV curve's shape comes from the baselines of the bars below the Project, scaled to end at BAC on the Project Finish milestone's baseline date (the Project's baseline finish when there is none)."],
    ['Baseline changes', 'Each report date is measured against the baseline in effect on that date; past rows are never recalculated. See the Baselines sheet.'],
    ['Work days', 'Monday to Friday.'],
    ...(older ? [['Left out', `${older} older snapshots, past the limit of ${MAX_EV_SNAPSHOTS}`]] : []),
    ...(rep.unbaselined.length ? [['No baseline', rep.unbaselined.map(b => b.name).join(', ')]] : []),
    [''],
    ['Column', 'Meaning'],
    ...EV_COLUMNS.map(([, heading, , hover]) => [heading, hover]),
  ])
  about.getColumn(1).width = 20
  about.getColumn(2).width = 100
  about.getRow(1).font = { bold: true, size: 14 }
  const buffer = await book.xlsx.writeBuffer()
  const name = `Timebars_EV_${safe(project.number)}_${safe(project.name) || 'project'}_${fmtDate(runAt.slice(0, 10))}.xlsx`
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
    },
  })
}
