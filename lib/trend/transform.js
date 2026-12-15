// lib/trend/transform.js — one published pubset -> one trend snapshot in star-schema shape (Project trends, Jim 15 Dec 2026).
// Pure: no fetch, no Strapi. Used by /api/ai/trend-capture; tested by tests/trend-transform.mjs on the demo data.
//
// Inputs are the pubset's own published stores:
//   tb           tbTimebars rows: identity, hierarchy, schedule, hours, cost (the published tbmdjoined has no
//                tbL1-tbL5, tbHierarchyOrder or tbSubType, so it cannot be the only source)
//   tbmdjoined   joined rows: the 133 metadata fields and the active baseline (blStart, blFinish, blWork, blCost)
//   tbadminpanel the report date (apStatusDate of "Standard Config Settings")
//   tbschema     field labels for fact_bar_metadata (optional)
// Output: { meta, bars, metadata, projects }. `bars` holds fact_bar_snapshot rows with their dim_bar columns,
// `metadata` the fact_bar_metadata rows (non-empty values only), `projects` one fact_project_snapshot row per
// Project. Keys that need the stored snapshot (snapshot_key) are added when the tables are served.
import { toIsoDate, workDaysBetween } from '@/lib/trend/dates'
import {
  TREND_FIELD_VERSION, TREND_BAR_COLUMNS, TREND_BASELINE_COLUMNS, TREND_CHARTED_MD, TREND_MD_FIELDS,
  TREND_MD_NUMBER_FIELDS, HEALTH_SCORES,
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

/**
 * @param {object} p
 * @param {object[]} p.tb           tbTimebars rows
 * @param {object[]} p.tbmdjoined   tbMdJoined rows
 * @param {object[]} [p.tbschema]   tbSchema rows (labels)
 * @param {string}   p.reportDate   'YYYY-MM-DD'
 * @param {object}   p.pubset       { id, name, source_product, owner, Customer_id }
 * @param {boolean}  [p.includeL5]  keep Allocation rows
 * @param {string}   [p.label]
 * @param {string}   p.capturedBy   email of the user who captured
 * @param {string}   [p.capturedAt] ISO date-time (default now)
 */
export function buildSnapshot({ tb, tbmdjoined, tbschema, reportDate, pubset, includeL5 = false, label = '', capturedBy, capturedAt }) {
  const tbRows = (Array.isArray(tb) ? tb : []).filter(r => r && text(r.tbID))
  const joined = new Map()
  for (const r of Array.isArray(tbmdjoined) ? tbmdjoined : []) {
    const id = text(r?.tbID)
    // one row per bar: the active baseline (BL01) is the only one joined; keep the first if a store has more
    if (id && !joined.has(id)) joined.set(id, r)
  }
  const labels = new Map((Array.isArray(tbschema) ? tbschema : [])
    .map(s => [text(s?.tbSchInternalFieldName), text(s?.tbSchLabel)]).filter(([k, v]) => k && v))

  // Ancestors by hierarchy place: project and portfolio of each bar (Agilebars has no portfolios).
  const byPlace = new Map()
  for (const r of tbRows) if (isType(r, 'project') || isType(r, 'portfolio') || isType(r, 'program')) byPlace.set(place(r.tbHierarchyOrder), r)
  const ancestor = (r, types) => {
    const parts = place(r.tbHierarchyOrder).split('.')
    for (let n = parts.length; n > 0; n--) {
      const a = byPlace.get(parts.slice(0, n).join('.'))
      if (a && types.some(t => isType(a, t))) return a
    }
    return null
  }

  const kept = tbRows.filter(r => !isRiskIssueOrCr(r) && (includeL5 || !isType(r, 'allocation')))
  const numberFields = new Set(TREND_MD_NUMBER_FIELDS)
  const charted = new Set(TREND_CHARTED_MD.map(([f]) => f))
  const bars = []
  const metadata = []

  for (const r of kept) {
    const j = joined.get(text(r.tbID)) || {}
    const project = isType(r, 'project') ? r : ancestor(r, ['project'])
    const portfolio = ancestor(r, ['portfolio', 'program'])
    const bar = {
      tb_id: text(r.tbID),
      bar_name: text(r.tbName),
      level: text(r.tbType),
      level_no: LEVEL_NO[text(r.tbType).toLowerCase()] ?? null,
      sub_type: text(r.tbSubType),
      wbs: text(r.tbHierarchyOrder),
      project_id: project ? text(project.tbID) : '',
      project_name: project ? text(project.tbName) : '',
      portfolio_id: portfolio ? text(portfolio.tbID) : '',
      portfolio_name: portfolio ? text(portfolio.tbName) : '',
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
    for (const [src, col, kind] of TREND_CHARTED_MD) {
      if (kind === 'number') bar[col] = round(toNumber(j[src]))
      else bar[col] = text(j[src])
      if (kind === 'health') bar[`${col}_score`] = healthScore(j[src])
    }
    bars.push(bar)

    for (const f of TREND_MD_FIELDS) {
      if (charted.has(f)) continue
      const v = j[f]
      if (v === null || v === undefined || typeof v === 'object' || text(v) === '') continue
      metadata.push({
        tb_id: bar.tb_id,
        field_name: f,
        field_label: labels.get(f) || f,
        value_text: text(v),
        value_number: numberFields.has(f) ? round(toNumber(v), 4) : null,
      })
    }
  }

  // One row per Project. The app has already rolled hours and cost up to the Project bar, so its own measures are
  // the project's totals; the counts come from the bars kept in this snapshot.
  const projects = bars.filter(b => b.level.toLowerCase() === 'project').map(p => {
    const mine = bars.filter(b => b.project_id === p.tb_id && b !== p)
    const milestones = mine.filter(b => b.is_milestone)
    const pick = {}
    for (const k of ['project_name', 'portfolio_id', 'portfolio_name', 'report_date', 'forecast_start', 'forecast_finish',
      'actual_start', 'actual_finish', 'duration_days', 'remaining_days', 'percent_complete', 'work_hours', 'actual_hours',
      'remaining_hours', 'budget_hours', 'cost', 'actual_cost', 'remaining_cost', 'budget_cost', 'baseline_start',
      'baseline_finish', 'baseline_hours', 'baseline_cost', 'finish_variance_days', 'cost_variance', 'hours_variance',
      'status', 'stage', 'phase', 'priority', 'health_overall', 'health_overall_score', 'health_schedule',
      'health_schedule_score', 'health_cost', 'health_cost_score']) pick[k] = p[k]
    return {
      project_id: p.tb_id,
      ...pick,
      bar_count: mine.length + 1,
      task_count: mine.filter(b => b.level.toLowerCase() === 'task').length,
      tasks_complete: mine.filter(b => b.level.toLowerCase() === 'task' && b.percent_complete >= 100).length,
      milestone_count: milestones.length,
      milestones_late: milestones.filter(b => b.finish_variance_days !== null && b.finish_variance_days > 0).length,
      milestones_overdue: milestones.filter(b => b.percent_complete < 100 && b.forecast_finish && b.forecast_finish < reportDate).length,
    }
  })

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
  }
  return { meta, bars, metadata, projects }
}
