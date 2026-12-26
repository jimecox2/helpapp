// lib/trend/transform.js — one published pubset -> one trend snapshot in star-schema shape (Project trends, Jim 15 Dec 2026).
// Pure: no fetch, no Strapi. Used by /api/ai/trend-capture; tested by tests/trend-transform.mjs on the demo data.
//
// Inputs are the pubset's own published stores:
//   tb           tbTimebars rows: identity, hierarchy, schedule, hours, cost (the published tbmdjoined has no
//                tbL1-tbL5, tbHierarchyOrder or tbSubType, so it cannot be the only source)
//   tbmdjoined   joined rows: the 133 metadata fields and the active baseline (blStart, blFinish, blWork, blCost)
//   tbadminpanel the report date (apStatusDate of "Standard Config Settings")
//   tbbaseline   the Projects' baseline rows, every slot (field version 3): BL01's taken on / by / note on the Project
//                row, and a small `baselines` list per Project (when each baseline was set, its dates and totals)
//   (tbschema is not read: column names follow the source field, lib/trend/fields.js)
// Output: { meta, bars, metadata, projects } (field version 2, Jim 16 Dec 2026; columns named after their source
// field, lib/trend/fields.js). `bars` one row per bar; `projects` one row per Project; `metadata` wide, one row
// per bar: tb_id, then every TREND_METADATA_FIELDS column (empty string when the bar has no value).
import { toIsoDate, workDaysBetween } from '@/lib/trend/dates'
import {
  TREND_FIELD_VERSION, TREND_BAR_COLUMNS, TREND_BASELINE_COLUMNS, TREND_BAR_MD, TREND_PROJECT_MD,
  TREND_PROJECT_NUMBER_MD, findFinishMilestone, TREND_METADATA_FIELDS, HEALTH_SCORES, TREND_BASELINE_HEADER, TREND_BASELINE_SLOTS_KEPT,
  normalizeProjectNumber, checkProjectNumbers, projectNumbersKey,
} from '@/lib/trend/fields'

export const AP_CONFIG_NAME = 'Standard Config Settings'

// Risks, issues and change requests are stored as tbType Task with tbSubType Risk / Issue / CR (older data: tbType).
// They carry no schedule, so they are left out of trend bars (Jim, 15 Dec 2026). Same rule as tbrunp isRiskIssueOrCr().
const NOT_SCHEDULED = new Set(['risk', 'issue', 'change request', 'cr'])
export const isRiskIssueOrCr = (row) => NOT_SCHEDULED.has(String(row?.tbType ?? '').toLowerCase())
  || NOT_SCHEDULED.has(String(row?.tbSubType ?? '').toLowerCase())

const LEVEL_NO = { portfolio: 1, program: 1, project: 2, 'sub-project': 3, task: 4, milestone: 4, allocation: 5 }
const isType = (row, t) => String(row?.tbType ?? '').toLowerCase() === t

const text = (v) => (v === null || v === undefined ? '' : String(v).trim())

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' }
/** Metadata value -> plain text: rich text (HTML from the editor) loses its tags; objects (old rich text) are left out. */
export function plainText(v) {
  if (v === null || v === undefined || typeof v === 'object') return ''
  const s = String(v)
  if (!/[<&]/.test(s)) return s.trim()
  return s.replace(/<\s*(br|\/p|\/li|\/h[1-6]|\/div)\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e])
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

/** '10,996.90' -> 10996.9; empty, 'na' or junk -> null. */
export function toNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  const s = text(v).replace(/,/g, '')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
const round = (n, dp = 2) => (n === null ? null : Math.round(n * 10 ** dp) / 10 ** dp)

/** Green 3, Yellow 2, Red 1; Not Assessed or empty -> null. */
export function healthScore(v) {
  const s = HEALTH_SCORES[text(v).toLowerCase()]
  return s === undefined ? null : s
}

// '01.01.03.00.00' -> '01.01.03' (the bar's place; an ancestor's place is a prefix of it)
const place = (order) => text(order).split('.').filter(Boolean).join('.').replace(/(\.00)+$/, '')

/** The pubset's report date as 'YYYY-MM-DD', from its tbadminpanel rows. */
export function reportDateOf(adminPanelRows) {
  const rows = Array.isArray(adminPanelRows) ? adminPanelRows : []
  const ap = rows.find(r => r?.ap_name === AP_CONFIG_NAME) || rows.find(r => r?.apStatusDate)
  return toIsoDate(ap?.apStatusDate)
}

/** tbBaseline rows -> Map(Project tbID -> [{ slot, taken_on, taken_by, note, start, finish, hours, cost }], BL01 first). */
export function baselineSlots(rows, projectIds) {
  const out = new Map()
  for (const r of Array.isArray(rows) ? rows : []) {
    const m = /^BL(\d+):(.+)$/.exec(text(r?.tbID))
    if (!m || Number(m[1]) < 1 || !projectIds.has(m[2])) continue
    if (!out.has(m[2])) out.set(m[2], [])
    out.get(m[2]).push({
      slot: Number(m[1]), taken_on: toIsoDate(r.blTakenOn), taken_by: text(r.blTakenBy), note: plainText(r.blNote),
      start: toIsoDate(r.tbStart), finish: toIsoDate(r.tbFinish), hours: round(toNumber(r.tbWork)), cost: round(toNumber(r.tbCost)),
    })
  }
  for (const [id, list] of out) {
    const seen = new Set()
    out.set(id, list.sort((a, b) => a.slot - b.slot).filter(x => !seen.has(x.slot) && seen.add(x.slot)).slice(0, TREND_BASELINE_SLOTS_KEPT))
  }
  return out
}

/**
 * @param {object} p
 * @param {object[]} p.tb           tbTimebars rows
 * @param {object[]} [p.tbbaseline] tbBaseline rows (every slot); without it the baseline history is empty
 * @param {object[]} p.tbmdjoined   tbMdJoined rows
 * @param {string}   p.reportDate   'YYYY-MM-DD'
 * @param {object}   p.pubset       { id, name, source_product, owner, Customer_id }
 * @param {boolean}  [p.includeL5]  keep Allocation rows
 * @param {string}   [p.label]
 * @param {string}   p.capturedBy   email of the user who captured
 * @param {string}   [p.capturedAt] ISO date-time (default now)
 */
export function buildSnapshot({ tb, tbmdjoined, tbbaseline, reportDate, pubset, includeL5 = false, label = '', capturedBy, capturedAt }) {
  const tbRows = (Array.isArray(tb) ? tb : []).filter(r => r && text(r.tbID))
  const joined = new Map()
  for (const r of Array.isArray(tbmdjoined) ? tbmdjoined : []) {
    const id = text(r?.tbID)
    // one row per bar: the active baseline (BL01) is the only one joined; keep the first if a store has more
    if (id && !joined.has(id)) joined.set(id, r)
  }

  // Ancestors: project and portfolio of each bar (Agilebars has no portfolios). By the parent link first; the hierarchy
  // place is only right after a recalculation in the app, so it is used when the parent is not in the pubset.
  const byId = new Map(tbRows.map(r => [text(r.tbID), r]))
  const byPlace = new Map()
  for (const r of tbRows) if (isType(r, 'project') || isType(r, 'portfolio') || isType(r, 'program')) byPlace.set(place(r.tbHierarchyOrder), r)
  const ancestor = (r, types) => {
    if (byId.has(text(r.tbSelfKey2))) {
      let a = r
      for (let i = 0; a && i < 20; i++) {   // the limit guards a hierarchy that loops
        if (types.some(t => isType(a, t))) return a
        a = byId.get(text(a.tbSelfKey2))
      }
      return null
    }
    const parts = place(r.tbHierarchyOrder).split('.')
    for (let n = parts.length; n > 0; n--) {
      const a = byPlace.get(parts.slice(0, n).join('.'))
      if (a && types.some(t => isType(a, t))) return a
    }
    return null
  }

  const kept = tbRows.filter(r => !isRiskIssueOrCr(r) && (includeL5 || !isType(r, 'allocation')))
  const bars = []
  const metadata = []
  const extra = new Map()   // tb_id -> project-only columns, for Project bars

  for (const r of kept) {
    const j = joined.get(text(r.tbID)) || {}
    const project = isType(r, 'project') ? r : ancestor(r, ['project'])
    const portfolio = ancestor(r, ['portfolio', 'program'])
    const pj = project ? joined.get(text(project.tbID)) || {} : {}
    const bar = {
      tb_id: text(r.tbID),
      bar_name: text(r.tbName),
      tb_type: text(r.tbType),
      level_no: LEVEL_NO[text(r.tbType).toLowerCase()] ?? null,
      sub_type: text(r.tbSubType),
      hierarchy_id: text(r.tbHierarchyOrder),
      parent_bar: text(r.tbSelfKey2),
      project_number: normalizeProjectNumber(pj.tbMDProjectNumber),
      project_name: project ? text(project.tbName) : '',
      portfolio_name: portfolio ? text(portfolio.tbName) : '',
      owner: text(r.tbOwner ?? j.tbOwner),
      is_milestone: isType(r, 'milestone') || text(r.tbSubType).toLowerCase() === 'milestone',
      report_date: reportDate,
    }
    for (const [src, col, kind] of TREND_BAR_COLUMNS) {
      bar[col] = kind === 'date' ? toIsoDate(r[src]) : round(toNumber(r[src]) ?? 0)
    }
    for (const [src, col, kind] of TREND_BASELINE_COLUMNS) {
      bar[col] = kind === 'date' ? toIsoDate(j[src]) : round(toNumber(j[src]))
    }
    bar.finish_variance_days = workDaysBetween(bar.baseline_finish, bar.forecast_finish)
    bar.cost_variance = bar.baseline_cost === null ? null : round(bar.cost - bar.baseline_cost)
    bar.hours_variance = bar.baseline_hours === null ? null : round(bar.work_hours - bar.baseline_hours)
    for (const [src, col, kind] of TREND_BAR_MD) bar[col] = kind === 'score' ? healthScore(j[src]) : plainText(j[src])
    bars.push(bar)
    // where the bar's project is found again in the projects step
    bar._project = project ? text(project.tbID) : ''

    if (isType(r, 'project')) {
      const cols = {}
      for (const [src, col] of TREND_PROJECT_MD) cols[col] = plainText(j[src])
      for (const [src, col] of TREND_PROJECT_NUMBER_MD) cols[col] = round(toNumber(j[src]), 4)
      extra.set(bar.tb_id, cols)
    }

    const row = { tb_id: bar.tb_id }
    for (const [src, col] of TREND_METADATA_FIELDS) row[col] = plainText(j[src])
    metadata.push(row)
  }

  // Projects are keyed by their Project Number (field version 4): one without a number, or with a number used twice in
  // this pubset, is left out with all its bars, and named in `skipped` for the app's message.
  const { ok: numbered, skipped } = checkProjectNumbers(bars.filter(b => b.tb_type.toLowerCase() === 'project')
    .map(b => ({ tbId: b.tb_id, name: b.bar_name, number: b.project_number })))
  const dropped = new Set(skipped.map(p => p.tbId))
  if (dropped.size) {
    const out = new Set(bars.filter(b => dropped.has(b.tb_id) || dropped.has(b._project)).map(b => b.tb_id))
    for (let i = bars.length - 1; i >= 0; i--) if (out.has(bars[i].tb_id)) bars.splice(i, 1)
    for (let i = metadata.length - 1; i >= 0; i--) if (out.has(metadata[i].tb_id)) metadata.splice(i, 1)
  }

  // One row per Project. The app has already rolled hours and cost up to the Project bar, so its own measures are
  // the project's totals; the counts come from the bars kept in this snapshot.
  const ROW_COLUMNS = ['tb_id', 'project_number', 'project_name', 'portfolio_name', 'hierarchy_id', 'parent_bar', 'owner',
    'project_manager', 'escalation_level', 'report_date', 'forecast_start', 'forecast_finish', 'actual_start',
    'actual_finish', 'duration_days', 'remaining_days', 'percent_complete', 'work_hours', 'actual_hours',
    'remaining_hours', 'budget_hours', 'cost', 'actual_cost', 'remaining_cost', 'budget_cost', 'baseline_start',
    'baseline_finish', 'baseline_hours', 'baseline_cost', 'finish_variance_days', 'cost_variance', 'hours_variance',
    'status', 'stage', 'phase', 'priority', 'health_schedule_status', 'health_overall_score', 'health_scope_score',
    'health_cost_score', 'health_issues_score', 'health_risk_score', 'health_schedule_score', 'health_hours_score']
  const slots = baselineSlots(tbbaseline, new Set(bars.filter(b => b.tb_type.toLowerCase() === 'project').map(b => b.tb_id)))
  // The Project Finish milestone (field version 5): the latest milestone with a finish name (isFinishMilestoneName) under the
  // Project. The app stops a Publish without one, so it is normally there; when it is not, its columns are empty.
  const finishInput = bars.map(b => ({ tbId: b.tb_id, name: b.bar_name, type: b.tb_type, parent: b.parent_bar, order: b.hierarchy_id,
    date: b.forecast_start, finish: b.forecast_finish, baselined: !!(b.baseline_start || b.baseline_finish) }))
  const finishOf = (p) => {
    const { milestone, later } = findFinishMilestone({ tbId: p.tb_id, order: p.hierarchy_id }, finishInput)
    const bar = milestone ? bars.find(b => b.tb_id === milestone.tbId) : null
    const baseline = bar ? bar.baseline_start || bar.baseline_finish : null
    return {
      finish_milestone_id: bar ? bar.tb_id : '',
      finish_milestone_name: bar ? bar.bar_name : '',
      finish_milestone_date: bar ? bar.forecast_start : null,
      finish_milestone_baseline: baseline || null,
      finish_milestone_variance_days: bar ? workDaysBetween(baseline, bar.forecast_start) : null,
      bars_after_finish: later.length,
    }
  }
  const projects = bars.filter(b => b.tb_type.toLowerCase() === 'project').map(p => {
    const mine = bars.filter(b => b._project === p.tb_id && b !== p)
    const milestones = mine.filter(b => b.is_milestone)
    const pick = {}
    for (const k of ROW_COLUMNS) pick[k] = p[k]
    const history = slots.get(p.tb_id) || []
    const active = history.find(x => x.slot === 1) || {}
    const header = {}
    for (const [src, col] of TREND_BASELINE_HEADER) header[col] = active[{ blTakenOn: 'taken_on', blTakenBy: 'taken_by', blNote: 'note' }[src]] ?? (col === 'baseline_taken_on' ? null : '')
    return {
      ...pick,
      ...header,
      ...extra.get(p.tb_id),
      bar_count: mine.length + 1,
      task_count: mine.filter(b => b.tb_type.toLowerCase() === 'task').length,
      tasks_complete: mine.filter(b => b.tb_type.toLowerCase() === 'task' && b.percent_complete >= 100).length,
      milestone_count: milestones.length,
      milestones_late: milestones.filter(b => b.finish_variance_days !== null && b.finish_variance_days > 0).length,
      milestones_overdue: milestones.filter(b => b.percent_complete < 100 && b.forecast_finish && b.forecast_finish < reportDate).length,
      ...finishOf(p),
      baselines: history,
    }
  })
  for (const b of bars) delete b._project

  const meta = {
    pubset_id: Number(pubset?.id) || null,
    pubset_name: text(pubset?.name),
    source_product: text(pubset?.source_product),
    owner: text(pubset?.owner),
    Customer_id: text(pubset?.Customer_id),
    report_date: reportDate,
    label: text(label).slice(0, 100),
    captured_at: capturedAt || new Date().toISOString(),
    captured_by: text(capturedBy),
    includes_allocations: !!includeL5,
    bar_count: bars.length,
    field_version: TREND_FIELD_VERSION,
    project_numbers: projectNumbersKey(numbered.map(p => p.number)),
    project_list: numbered.map(p => ({ number: p.number, name: p.name })),
  }
  return { meta, bars, metadata, projects, skipped: skipped.map(({ tbId, name, number, reason }) => ({ tbId, name, number, reason })) }
}
