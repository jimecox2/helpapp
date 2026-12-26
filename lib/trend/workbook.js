// lib/trend/workbook.js — trend snapshots -> the sheets of the Excel download (Project trends, Jim 16 Dec 2026).
// Pure: no ExcelJS, no fetch. app/api/trend/export/route.js writes the result with ExcelJS; tests/trend-workbook.mjs
// checks it. Flat sheets (names repeated on each row, so a pivot table needs no lookup), real dates and numbers, and the
// key columns (snapshot_key, bar_key, pubset_key) at the right end so Power BI / Power Query can join the sheets.
import {
  TREND_FIELD_VERSION, TREND_MIN_FIELD_VERSION, TREND_BASELINE_HEADER, TREND_BAR_COLUMNS, TREND_BASELINE_COLUMNS, TREND_BAR_MD, TREND_PROJECT_MD,
  TREND_PROJECT_NUMBER_MD, TREND_METADATA_FIELDS,
} from '@/lib/trend/fields'

export const MAX_SNAPSHOTS = 200
export const MAX_BAR_ROWS = 200000
export const EXCEL_CELL_MAX = 32767

// [column, source field] for the identity and derived columns (the rest come from lib/trend/fields.js)
const IDENTITY = [
  ['tb_id', 'tbID'], ['bar_name', 'tbName'], ['tb_type', 'tbType'], ['level_no', 'level of tbType (1 Portfolio ... 5 Allocation)'],
  ['sub_type', 'tbSubType'], ['hierarchy_id', 'tbHierarchyOrder'], ['parent_bar', 'tbSelfKey2'],
  ['project_number', "tbMDProjectNumber of the bar's Project (trimmed, upper case): the key of a Project's trend history"], ['project_name', "tbName of the bar's Project"],
  ['portfolio_name', "tbName of the bar's Portfolio / Program"], ['owner', 'tbOwner'],
  ['is_milestone', 'tbType or tbSubType Milestone'],
]
const DERIVED = [
  ['finish_variance_days', 'work days (Mon-Fri) from baseline finish to forecast finish; later = positive'],
  ['cost_variance', 'cost - baseline_cost'], ['hours_variance', 'work_hours - baseline_hours'],
]
const COUNTS = [
  ['bar_count', 'bars of the Project in the snapshot, the Project included'], ['task_count', 'Tasks of the Project'],
  ['tasks_complete', 'Tasks at 100 %'], ['milestone_count', 'milestones of the Project'],
  ['milestones_late', 'milestones finishing after their baseline finish'],
  ['milestones_overdue', 'milestones not complete with a forecast finish before the report date'],
]
// The Project Finish milestone (field version 5)
const FINISH = [
  ['finish_milestone_id', 'the Project Finish milestone: the latest milestone under the Project named with "finish" and "project" (proj) or "contract" (cont)'],
  ['finish_milestone_name', "the Project Finish milestone's name"],
  ['finish_milestone_date', "the Project Finish milestone's date (its start)"],
  ['finish_milestone_baseline', "the Project Finish milestone's date in the active baseline (BL01)"],
  ['finish_milestone_variance_days', 'work days from the baseline date to the current date of the Project Finish milestone (+ = late)'],
  ['bars_after_finish', 'bars of the Project that finish after the Project Finish milestone (should be 0)'],
]
const DATE_COLUMNS = new Set(['report_date', 'forecast_start', 'forecast_finish', 'actual_start', 'actual_finish',
  'baseline_start', 'baseline_finish', 'finish_milestone_date', 'finish_milestone_baseline'])

const BAR_COLUMNS = [
  ...IDENTITY.map(([c]) => c).filter(c => c !== 'project_number'),
  ...TREND_BAR_MD.slice(0, 2).map(([, c]) => c),   // project_manager, escalation_level next to owner
  ...TREND_BAR_COLUMNS.map(([, c]) => c), ...TREND_BASELINE_COLUMNS.map(([, c]) => c), ...DERIVED.map(([c]) => c),
  ...TREND_BAR_MD.slice(2).map(([, c]) => c),
]
const PROJECT_COLUMNS = [
  'tb_id', 'project_name', 'portfolio_name', 'hierarchy_id', 'parent_bar', 'owner',
  ...TREND_BAR_MD.slice(0, 2).map(([, c]) => c), ...TREND_PROJECT_MD.map(([, c]) => c),
  ...TREND_BAR_COLUMNS.map(([, c]) => c), ...TREND_BASELINE_COLUMNS.map(([, c]) => c),
  ...TREND_BASELINE_HEADER.map(([, c]) => c), ...DERIVED.map(([c]) => c),
  ...TREND_BAR_MD.slice(2).map(([, c]) => c), ...COUNTS.map(([c]) => c), ...FINISH.map(([c]) => c),
  ...TREND_PROJECT_NUMBER_MD.map(([, c]) => c),
]
const META_ID = ['tb_id', 'bar_name', 'tb_type', 'hierarchy_id', 'project_name']
const LEAD = ['report_date', 'project_number', 'label', 'pubset_name']   // a Project's history is read by its number
const METADATA_COLUMNS = TREND_METADATA_FIELDS.map(([, c]) => c)

/** column -> where it comes from (the About sheet's glossary). */
export const COLUMN_SOURCES = Object.freeze(Object.fromEntries([
  ['report_date', "the pubset's report date (apStatusDate) when the snapshot was taken"],
  ['label', 'the label typed in the capture popup'], ['pubset_name', 'the pubset'],
  ['snapshot_key', 'the snapshot (trend store id)'], ['bar_key', 'pubset id : tbID'], ['pubset_key', 'the pubset id'],
  ['source_product', "the pubset's product"], ['pubset_owner', "the pubset's owner"], ['Customer_id', "the pubset's Customer ID"],
  ['captured_by', 'who said Capture'], ['captured_at', 'when (UTC)'], ['snapshot_bars', 'bars in the snapshot'], ['snapshot_state', 'live, or archived (only with the Include archived tick on the Trends page)'],
  ['includes_allocations', 'Allocations (L5) kept, the choice in the capture popup'], ['field_version', 'the snapshot layout (5 = this one: Projects keyed by Project Number, with their Project Finish milestone; 4 has no milestone columns)'],
  ['projects', 'the Project Numbers in the snapshot'],
  ...IDENTITY, ...DERIVED, ...COUNTS, ...FINISH,
  ...TREND_BAR_COLUMNS.map(([s, c]) => [c, s]),
  ...TREND_BASELINE_COLUMNS.map(([s, c]) => [c, `${s} (active baseline BL01)`]),
  ...TREND_BASELINE_HEADER.map(([s, c]) => [c, `${s} of the Project's active baseline (BL01): when it was set, by whom, its note`]),
  ...TREND_BAR_MD.map(([s, c, k]) => [c, k === 'score' ? `${s} as 3 Green, 2 Yellow, 1 Red; empty = Not Assessed` : s]),
  ...TREND_PROJECT_MD.map(([s, c]) => [c, s]), ...TREND_PROJECT_NUMBER_MD.map(([s, c]) => [c, s]),
  ...TREND_METADATA_FIELDS.map(([s, c]) => [c, s]),
]))

const isoToDate = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? new Date(`${v.slice(0, 10)}T00:00:00Z`) : null)

/** One value as it goes into a cell: dates as Date, long text cut to Excel's limit. */
export function cellValue(col, v) {
  if (v === null || v === undefined) return null
  if (col === 'captured_at') { const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d }
  if (DATE_COLUMNS.has(col)) return isoToDate(v)
  if (typeof v === 'string' && v.length > EXCEL_CELL_MAX) return `${v.slice(0, EXCEL_CELL_MAX - 20)} ...(cut by Excel)`
  return v
}

const sheet = (name, columns) => ({ name, columns, rows: [] })
const head = (snap) => ({ report_date: snap.report_date, label: snap.label || '', pubset_name: snap.pubset_name || '' })
const numbersOf = (snap) => String(snap.project_numbers || '').split('|').filter(Boolean)
const keys = (snap, tbId) => ({ snapshot_key: snap.documentId || '', bar_key: tbId === undefined ? undefined : `${snap.pubset_id}:${tbId}`, pubset_key: snap.pubset_id })

/** A new workbook model: About, Bar history, Project history, Metadata, Snapshots. */
export function newTrendWorkbook() {
  return {
    sheets: {
      bars: sheet('Bar history', [...LEAD, ...BAR_COLUMNS, 'snapshot_key', 'bar_key', 'pubset_key']),
      projects: sheet('Project history', [...LEAD, ...PROJECT_COLUMNS, 'snapshot_key', 'bar_key', 'pubset_key']),
      metadata: sheet('Metadata', [...LEAD, ...META_ID, ...METADATA_COLUMNS, 'snapshot_key', 'bar_key', 'pubset_key']),
      snapshots: sheet('Snapshots', ['snapshot_key', 'projects', 'pubset_key', 'pubset_name', 'source_product', 'pubset_owner', 'Customer_id',
        'report_date', 'label', 'captured_by', 'captured_at', 'snapshot_bars', 'includes_allocations', 'field_version', 'snapshot_state']),
    },
    skipped: [],   // snapshots left out, with the reason
    cut: false,    // true when MAX_BAR_ROWS was reached
  }
}

/**
 * Adds one whole snapshot (from the trend store) to the model. Answers false when it was left out.
 * With `project` (a Project Number) only that Project's rows are added.
 */
export function addSnapshot(wb, snap, { project = '', state = 'live' } = {}) {
  if (!snap) return false
  const name = `${snap.pubset_name || snap.pubset_id} ${snap.report_date}${snap.label ? ` (${snap.label})` : ''}`
  const v = Number(snap.field_version) || 1
  if (v < TREND_MIN_FIELD_VERSION || v > TREND_FIELD_VERSION) {
    wb.skipped.push(`${name}: taken with field version ${snap.field_version || 1}; capture it again`)
    return false
  }
  const mine = (r) => !project || r.project_number === project
  const bars = (Array.isArray(snap.bars) ? snap.bars : []).filter(mine)
  if (wb.sheets.bars.rows.length + bars.length > MAX_BAR_ROWS) {
    wb.cut = true
    wb.skipped.push(`${name}: past the limit of ${MAX_BAR_ROWS.toLocaleString('en-US')} bar rows; pick fewer snapshots`)
    return false
  }
  const h = head(snap)
  const byId = new Map(bars.map(b => [b.tb_id, b]))
  for (const b of bars) wb.sheets.bars.rows.push({ ...b, ...h, ...keys(snap, b.tb_id) })
  for (const p of (Array.isArray(snap.projects) ? snap.projects : []).filter(mine)) {
    const { baselines, ...row } = p   // the baseline history list stays in the store (Earned Value uses it)
    wb.sheets.projects.rows.push({ ...row, ...h, ...keys(snap, p.tb_id) })
  }
  for (const m of Array.isArray(snap.metadata) ? snap.metadata : []) {
    if (project && !byId.has(m.tb_id)) continue
    const b = byId.get(m.tb_id) || {}
    const id = Object.fromEntries([...META_ID, 'project_number'].map(c => [c, b[c] ?? (c === 'tb_id' ? m.tb_id : '')]))
    wb.sheets.metadata.rows.push({ ...m, ...id, ...h, ...keys(snap, m.tb_id) })
  }
  wb.sheets.snapshots.rows.push({
    snapshot_key: snap.documentId || '', projects: numbersOf(snap).join(', '), pubset_key: snap.pubset_id, pubset_name: snap.pubset_name || '',
    source_product: snap.source_product || '', pubset_owner: snap.owner || '', Customer_id: snap.Customer_id || '',
    report_date: snap.report_date, label: snap.label || '', captured_by: snap.captured_by || '',
    captured_at: snap.captured_at || null, snapshot_bars: snap.bar_count ?? bars.length,
    includes_allocations: !!snap.includes_allocations, field_version: snap.field_version, snapshot_state: state,
  })
  return true
}

/** The About sheet's rows: what was picked, then the glossary. */
export function aboutRows(wb, { madeBy, madeAt, tenant, from, to, project = '', includeArchived = false }) {
  const s = wb.sheets
  const rows = [
    ['Timebars project trends'],
    ['Made', madeAt], ['Made by', madeBy || ''], ['Organisation', tenant || ''],
    ['Project', project || '(all Projects of the picked snapshots)'],
    ['Report dates from', from || '(all)'], ['Report dates to', to || '(all)'],
    ['Archived snapshots', includeArchived ? 'included (snapshot_state = archived)' : 'left out'],
    ['Snapshots', s.snapshots.rows.length], ['Bar rows', s.bars.rows.length], ['Project rows', s.projects.rows.length],
    ['Field version', TREND_FIELD_VERSION],
  ]
  if (wb.skipped.length) rows.push([], ['Left out'], ...wb.skipped.map(t => ['', t]))
  rows.push([], ['Column', 'Where it comes from'])
  const seen = new Set()
  for (const sh of [s.bars, s.projects, s.metadata, s.snapshots]) {
    for (const c of sh.columns) {
      if (seen.has(c)) continue
      seen.add(c)
      rows.push([c, COLUMN_SOURCES[c] || ''])
    }
  }
  return rows
}

export const isDateColumn = (c) => DATE_COLUMNS.has(c)
