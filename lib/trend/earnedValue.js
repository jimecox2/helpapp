// lib/trend/earnedValue.js — Earned Value of one Project across its trend snapshots (Jim, 16 Dec 2026).
// Pure: no fetch, no Strapi. Used by /api/trend/ev; tested by tests/trend-ev.mjs.
// Plan: tbcdn `markdown/Design Docs/Project Trends Earned Value Report Plan.md`.
//
// Standards: ANSI/PMI 19-006-2019, SAE EIA-748, ISO 21508; time-based forecast by Earned Schedule (Lipke).
// Where each figure comes from (the "mix", Jim 16 Dec 2026; plan revision 2):
//   BAC  budget at completion   the Project row's baseline (BL01 when captured), hours or cost
//   EV   earned value           BAC x the Project row's % complete (the app's rollup: actual / forecast hours)
//   AC   actual                 the Project row's actual hours or cost (rolled up from allocations and tasks)
//   PV   planned value          the PV curve at the date. The curve's SHAPE comes from the leaf bars below the
//                               Project (each baseline spread evenly over its own baseline work days); it is scaled so
//                               it ends at the Project's BAC and runs from the Project's baseline start to its finish.
//                               No leaf with a baseline: a straight line.
//   SV = EV - PV, SPI = EV / PV, CV = EV - AC, CPI = EV / AC, EAC = BAC / CPI, ETC = EAC - AC, VAC = BAC - EAC,
//   TCPI = (BAC - EV) / (BAC - AC)
//   ES   earned schedule        work days from baseline start at which PV equalled EV
//   AT   actual time            work days from baseline start to the report date
//   SV(t) = ES - AT, SPI(t) = ES / AT, IEAC(t) = PD / SPI(t); projected finish = baseline start + IEAC(t) work days
// Work days are Monday to Friday (a snapshot carries no holiday calendar), the same rule as finish_variance_days.
// Leaves (curve shape only): the bars under the Project (by hierarchy_id) with no child of their own; Allocations (L5)
// are left out so the shape does not depend on whether a snapshot kept them.
// Baseline changes (EV standard): each report date is measured against the baseline in effect on that date (the one
// its snapshot froze); past points are never recalculated. Changes are found from one snapshot to the next and, with
// field version 3, from the Project's baseline history (BL01 = active, BL02 and up earlier: when, by whom, note).

import { workDaysBetween } from '@/lib/trend/dates'
import { projectByNumber } from '@/lib/trend/projects'

const DAY = 24 * 60 * 60 * 1000
const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const iso = (t) => new Date(t).toISOString().slice(0, 10)
const isWorkDay = (t) => { const w = new Date(t).getUTCDay(); return w !== 0 && w !== 6 }
const validIso = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null)
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : (v === null || v === undefined || v === '' ? null : (Number.isFinite(Number(v)) ? Number(v) : null)))
const r2 = (n) => (n === null || n === undefined || !Number.isFinite(n) ? null : Math.round(n * 100) / 100)
const div = (a, b) => (a === null || b === null || !b ? null : a / b)

/** The work days from `startIso` to `endIso`, both included (a weekend start moves to the Monday). */
export function workDayList(startIso, endIso) {
  const out = []
  if (!validIso(startIso) || !validIso(endIso)) return out
  for (let t = utc(startIso), e = utc(endIso); t <= e; t += DAY) if (isWorkDay(t)) out.push(iso(t))
  return out
}

/** The date `n` work days after day 1 (`n` = 1 is the first work day on or after `startIso`). */
export function workDayNumber(startIso, n) {
  let t = utc(startIso)
  while (!isWorkDay(t)) t += DAY
  for (let k = 1; k < n; k++) { t += DAY; while (!isWorkDay(t)) t += DAY }
  return iso(t)
}

// Index colours, the same Green / Yellow / Red as the other reports (Jim, 16 Dec 2026): the usual EV warning band.
export const INDEX_GREEN = 0.95
export const INDEX_RED = 0.9
/** SPI, SPI(t) or CPI -> 'Green' | 'Yellow' | 'Red' | null */
export function rateIndex(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return null
  if (v >= INDEX_GREEN) return 'Green'
  if (v >= INDEX_RED) return 'Yellow'
  return 'Red'
}

// --- product and unit -----------------------------------------------------------------------------------------------
// The licence decides the product (Jim, 16 Dec 2026): Timebars Hours with a Cost switch, Costbars Cost with an Hours
// switch, Agilebars Hours only.
const PRODUCT_OF = { AB: 'Agilebars', TB: 'Timebars', CB: 'Costbars' }
const PREFERENCE = ['Costbars', 'Timebars', 'Agilebars']
export const UNITS_OF = { Agilebars: ['hours'], Timebars: ['hours', 'cost'], Costbars: ['cost', 'hours'] }

/** Licence product codes ('TBT03', 'CBT02Demo'...) -> product names, in no particular order. */
export function productsFromCodes(codes = []) {
  return [...new Set(codes.map(c => PRODUCT_OF[String(c || '').toUpperCase().slice(0, 2)]).filter(Boolean))]
}

/** The product the report runs as: the pubset's own when licensed, else Costbars, Timebars, Agilebars; no licence -> the pubset's. */
export function evProduct(licensed = [], pubsetProduct = '') {
  const own = PREFERENCE.find(p => p.toLowerCase() === String(pubsetProduct || '').trim().toLowerCase()) || null
  if (own && licensed.includes(own)) return own
  const best = PREFERENCE.find(p => licensed.includes(p))
  return best || own || 'Timebars'
}

// --- the project's bars ---------------------------------------------------------------------------------------------
const place = (h) => String(h || '').split('.').filter(Boolean).join('.').replace(/(\.00)+$/, '')

/** The Project bar and its leaf bars (no Allocations) in one snapshot. */
export function projectLeaves(bars = [], projectId) {
  const project = bars.find(b => b.tb_id === projectId)
  if (!project) return { project: null, leaves: [] }
  const top = place(project.hierarchy_id)
  const under = bars.filter(b => b !== project && Number(b.level_no) !== 5 && String(b.tb_type).toLowerCase() !== 'allocation'
    && top && place(b.hierarchy_id).startsWith(`${top}.`))
  const places = under.map(b => place(b.hierarchy_id))
  const leaves = under.filter((b, i) => !places.some((p, j) => j !== i && p.startsWith(`${places[i]}.`)))
  return { project, leaves }
}

const FIELDS = { hours: { bl: 'baseline_hours', ac: 'actual_hours' }, cost: { bl: 'baseline_cost', ac: 'actual_cost' } }

/** Leaves with a baseline (dates and a value above 0), for the curve's shape. */
function shapeItems(leaves, unit) {
  const out = []
  for (const b of leaves) {
    const s = validIso(b.baseline_start)
    const e = validIso(b.baseline_finish)
    const v = num(b[FIELDS[unit].bl])
    if (s && e && v > 0) out.push({ start: s <= e ? s : e, finish: s <= e ? e : s, value: v })
  }
  return out
}

/**
 * The plan of one baseline: its work days and PV through the end of each one.
 * @param {object[]} items   [{ start, finish, value }] the shape (leaf baselines); may be empty
 * @param {object} [frame]   { start, finish, total }: the Project's baseline dates and BAC. Without it the items set them.
 * @returns {{ start, finish, days: string[], cum: number[], bac: number, straight: boolean }}  cum[0] = 0
 */
export function planOf(items, frame = {}) {
  const start = validIso(frame.start) || (items.length ? items.reduce((m, x) => (x.start < m ? x.start : m), items[0].start) : null)
  const finish = validIso(frame.finish) || (items.length ? items.reduce((m, x) => (x.finish > m ? x.finish : m), items[0].finish) : null)
  if (!start || !finish) return null
  const days = workDayList(start <= finish ? start : finish, start <= finish ? finish : start)
  if (!days.length) days.push(workDayNumber(start, 1))
  const index = new Map(days.map((d, i) => [d, i]))
  const daily = new Array(days.length).fill(0)
  // Hours of bars that start on that day (their first day). The app's engine counts a bar that starts on the report
  // date as not started yet, so PV at a report date leaves these out (pvAt).
  const firstDay = new Array(days.length).fill(0)
  for (const x of items) {
    let own = workDayList(x.start, x.finish)
    if (!own.length) own = [workDayNumber(x.start, 1)]   // a weekend-only bar is planned on the next work day
    const each = x.value / own.length
    if (own[0] === x.start) {
      const i0 = index.has(own[0]) ? index.get(own[0]) : (own[0] < days[0] ? 0 : days.length - 1)
      firstDay[i0] += each
    }
    for (const d of own) {
      // a leaf day outside the Project's baseline dates counts on its first or last day
      const i = index.has(d) ? index.get(d) : (d < days[0] ? 0 : days.length - 1)
      daily[i] += each
    }
  }
  const shapeTotal = daily.reduce((a, b) => a + b, 0)
  const total = num(frame.total) ?? shapeTotal
  const straight = !(shapeTotal > 0)
  const scale = straight ? 0 : total / shapeTotal
  const cum = [0]
  for (let i = 0; i < days.length; i++) cum.push(cum[i] + (straight ? total / days.length : daily[i] * scale))
  const first = straight ? new Array(days.length).fill(0) : firstDay.map(v => v * scale)
  return { start: days[0], finish: days[days.length - 1], days, cum, first, bac: total, straight }
}

/**
 * PV at a report date, by the app's engine rules (tbrunp tbschedulingengineCore.js pickScenario): a bar that straddles
 * the report date has done that day too, a bar that starts on it has not started. So the day's hours count, less those
 * of bars that start that day. Other dates (week ends on the curve) count the whole day.
 */
export function pvAt(plan, dateIso) {
  const k = daysElapsed(plan, dateIso)
  if (k > 0 && plan.days[k - 1] === dateIso && plan.first) return plan.cum[k] - plan.first[k - 1]
  return plan.cum[k]
}

/** The work days of the plan the PV at `dateIso` stands for (part of the report date's day when bars start on it). */
export function timeAt(plan, dateIso) {
  const k = daysElapsed(plan, dateIso)
  if (!(k > 0) || plan.days[k - 1] !== dateIso) return k
  const step = plan.cum[k] - plan.cum[k - 1]
  return step > 0 ? k - 1 + (pvAt(plan, dateIso) - plan.cum[k - 1]) / step : k
}

/** Work days of the plan done by the end of `dateIso` (0 before it starts, all of them after it ends). */
export function daysElapsed(plan, dateIso) {
  let k = 0
  while (k < plan.days.length && plan.days[k] <= dateIso) k++
  return k
}

/** Earned Schedule in work days: where the PV curve reaches `ev` (Lipke: whole days, then the part day). */
export function earnedSchedule(plan, ev) {
  const pd = plan.days.length
  if (!(ev > 0)) return 0
  if (ev >= plan.cum[pd] - 1e-9) return pd
  let k = 0
  while (k < pd && plan.cum[k + 1] <= ev) k++
  const step = plan.cum[k + 1] - plan.cum[k]
  return step > 0 ? k + (ev - plan.cum[k]) / step : k
}

/** PV at the end of each week (Friday) of the plan, plus its first and last day: the S curve. `until` cuts it. */
export function pvCurve(plan, until = null) {
  if (!plan) return []
  const out = [{ date: plan.days[0], pv: r2(plan.cum[1]) }]
  plan.days.forEach((d, i) => {
    if (i > 0 && (!until || d <= until) && (new Date(utc(d)).getUTCDay() === 5 || i === plan.days.length - 1)) out.push({ date: d, pv: r2(d === until ? pvAt(plan, d) : plan.cum[i + 1]) })
  })
  if (until && until > plan.days[0] && until < plan.days[plan.days.length - 1] && out[out.length - 1].date !== until) {
    out.push({ date: until, pv: r2(pvAt(plan, until)) })
  }
  return out
}

/** One snapshot's measures for the project, against the baseline that snapshot froze. */
export function measure(snapshot, projectId, unit) {
  const bars = snapshot.bars || []
  const { project, leaves } = projectLeaves(bars, projectId)
  if (!project) return null
  const prow = (snapshot.projects || []).find(p => p.tb_id === projectId) || {}
  const reportDate = snapshot.report_date
  const bac = num(project[FIELDS[unit].bl])
  const blStart = validIso(project.baseline_start)
  // The Project Finish milestone (field version 5, Jim 17 Dec 2026) sets the finish: its baseline date ends the plan
  // (the PV curve reaches BAC there) and its current date is the forecast finish. Without one (or not baselined) the
  // Project bar's own dates are used and the report warns.
  const msBaseline = validIso(prow.finish_milestone_baseline)
  const msDate = validIso(prow.finish_milestone_date)
  const fromMilestone = !!(prow.finish_milestone_id && msBaseline)
  const blFinish = fromMilestone ? msBaseline : validIso(project.baseline_finish)
  const head = {
    reportDate, label: snapshot.label || '', snapshotId: snapshot.documentId || '',
    finishSource: fromMilestone ? 'milestone' : 'project',
    finishMilestone: prow.finish_milestone_id ? { id: prow.finish_milestone_id, name: prow.finish_milestone_name || '', date: msDate, baseline: msBaseline } : null,
    forecastFinish: (fromMilestone && msDate) || validIso(project.forecast_finish), actualFinish: validIso(project.actual_finish),
    baselineTakenOn: validIso(prow.baseline_taken_on), baselineTakenBy: prow.baseline_taken_by || '', baselineNote: prow.baseline_note || '',
    history: Array.isArray(prow.baselines) ? prow.baselines : null,
    unbaselined: leaves.filter(b => !validIso(b.baseline_start) || !validIso(b.baseline_finish)).map(b => ({ tbId: b.tb_id, name: b.bar_name, type: b.tb_type })),
  }
  if (!(bac > 0) || !blStart || !blFinish) return { ...head, noBaseline: true }
  const plan = planOf(shapeItems(leaves, unit), { start: blStart, finish: blFinish, total: bac })
  if (!plan) return { ...head, noBaseline: true }

  const ev = bac * Math.min(Math.max(num(project.percent_complete) || 0, 0), 100) / 100
  const ac = num(project[FIELDS[unit].ac]) || 0
  const at = timeAt(plan, reportDate)
  const pv = pvAt(plan, reportDate)
  const pd = plan.days.length
  const es = earnedSchedule(plan, ev)
  const spit = at > 0 ? es / at : null
  const complete = ev >= bac - 1e-9
  let projected = null
  if (complete) projected = head.actualFinish || head.forecastFinish
  else if (spit && spit > 0) projected = workDayNumber(plan.start, Math.max(1, Math.round(pd / spit)))
  const cpi = div(ev, ac)
  const eac = cpi ? bac / cpi : null
  return {
    ...head,
    baselineStart: blStart, baselineFinish: blFinish, plannedDays: pd, straightLine: plan.straight,
    bac: r2(bac), pv: r2(pv), ev: r2(ev), ac: r2(ac),
    sv: r2(ev - pv), spi: r2(div(ev, pv)), cv: r2(ev - ac), cpi: r2(cpi),
    es: r2(es), esDate: es > 0 ? plan.days[Math.min(pd, Math.ceil(es)) - 1] : null, at: r2(at),
    svt: r2(es - at), spit: r2(spit), ieact: spit ? r2(pd / spit) : null, projectedFinish: projected,
    eac: r2(eac), etc: eac === null ? null : r2(eac - ac), vac: eac === null ? null : r2(bac - eac),
    tcpi: bac - ac > 0 ? r2((bac - ev) / (bac - ac)) : null,
    pctPlanned: r2((pv / bac) * 100), pctEarned: r2((ev / bac) * 100),
    _plan: plan,
  }
}

const baselineKey = (m) => `${m.bac}|${m.baselineStart}|${m.baselineFinish}|${m.baselineTakenOn || ''}`
const signed = (n) => (n > 0 ? `+${n}` : String(n))

/**
 * The whole report for one project.
 * @param {object[]} snapshots  whole snapshots holding the Project (any order, any pubset)
 * @param {string} projectId    the Project's Project Number (or its tb_id)
 * @param {'hours'|'cost'} unit
 * @returns {{ rows, curve, earlierCurves, bacSteps, changes, history, latest, summary, unbaselined, noBaseline }}
 */
export function earnedValueReport(snapshots, projectId, unit) {
  const ordered = [...snapshots].sort((a, b) => String(a.report_date).localeCompare(String(b.report_date)))
  const rows = []
  // The Project is found in each snapshot by its Project Number (field version 4), so a Project published through
  // another pubset, or with another tb_id, still lines up. A tb_id still works (tests, one pubset).
  for (const s of ordered) { const m = measure(s, projectByNumber(s, projectId)?.tb_id || projectId, unit); if (m) rows.push(m) }
  const measured = rows.filter(r => !r.noBaseline)

  // Baselines in effect, in order: a new one starts where the key changes from one measured row to the next.
  const periods = []
  for (const r of measured) {
    const key = baselineKey(r)
    const last = periods[periods.length - 1]
    if (!last || last.key !== key) periods.push({ key, first: r, rows: [r] })
    else last.rows.push(r)
  }
  const changes = []
  for (let i = 1; i < periods.length; i++) {
    const before = periods[i - 1].rows[periods[i - 1].rows.length - 1]
    const after = periods[i].first
    after.rebaselined = true
    const fd = workDaysBetween(before.baselineFinish, after.baselineFinish)
    changes.push({
      date: after.baselineTakenOn && after.baselineTakenOn > before.reportDate && after.baselineTakenOn <= after.reportDate ? after.baselineTakenOn : null,
      between: [before.reportDate, after.reportDate], by: after.baselineTakenBy, note: after.baselineNote,
      bacBefore: before.bac, bacAfter: after.bac, bacChange: r2(after.bac - before.bac),
      finishBefore: before.baselineFinish, finishAfter: after.baselineFinish, finishChangeDays: fd,
    })
  }
  for (const r of rows) r.rebaselined = !!r.rebaselined
  // table columns: change since the previous measured row
  measured.forEach((r, i) => {
    const p = measured[i - 1]
    r.bacChange = p ? r2(r.bac - p.bac) : null
    r.finishChangeDays = p ? workDaysBetween(p.baselineFinish, r.baselineFinish) : null
  })

  // Baseline history of the latest snapshot (field version 3): every slot, BL01 first; changes the snapshots never
  // saw (set and replaced between two captures, or before the first) show here and as flags on the chart.
  const lastRow = rows[rows.length - 1]
  const history = (lastRow?.history || []).map(h => ({ ...h, bac: unit === 'cost' ? h.cost : h.hours }))
  const flagged = new Set(changes.map(c => c.date).filter(Boolean))
  const seenFrom = measured.length ? measured[0].reportDate : null
  const unseen = history
    .filter(h => h.taken_on && !flagged.has(h.taken_on) && seenFrom && h.taken_on > seenFrom
      && !periods.some(p => p.first.baselineTakenOn === h.taken_on))
    .map(h => ({ date: h.taken_on, between: null, by: h.taken_by, note: h.note, bacBefore: null, bacAfter: h.bac,
      bacChange: null, finishBefore: null, finishAfter: h.finish, finishChangeDays: null, notCaptured: true, slot: h.slot }))

  const latest = measured[measured.length - 1] || null
  const curve = latest ? pvCurve(latest._plan) : []
  // Earlier baselines' curves, each up to where the next one took over
  const earlierCurves = periods.slice(0, -1).map((p, i) => {
    const next = periods[i + 1]
    const until = changes[i].date || next.first.reportDate
    return { from: p.first.reportDate, until, bac: p.first.bac, takenOn: p.first.baselineTakenOn, note: p.first.baselineNote, points: pvCurve(p.first._plan, until) }
  })
  const bacSteps = measured.map(r => ({ date: r.reportDate, bac: r.bac }))
  const unbaselined = lastRow ? lastRow.unbaselined : []
  // Warn when the latest snapshot had no baselined Project Finish milestone: the Project bar's finish was used.
  const fm = lastRow?.finishMilestone
  const finishWarning = !lastRow || lastRow.finishSource === 'milestone' ? ''
    : fm ? `The Project Finish milestone "${fm.name}" is not in the baseline, so the Project's own baseline finish is used instead.`
      : 'The Project Finish milestone is missing, so the Project\'s own finish dates are used instead. Add a milestone named, for example, "Project Finish" on the last date of the Project and baseline it.'
  for (const r of rows) { delete r._plan; delete r.unbaselined; delete r.history }
  const allChanges = [...changes, ...unseen].sort((a, b) => String(a.date || a.between?.[1]).localeCompare(String(b.date || b.between?.[1])))
  return {
    rows,
    curve,
    earlierCurves,
    bacSteps,
    changes: allChanges,
    history,
    latest,
    summary: latest ? summaryLine(latest, unit, { changes, first: measured[0] }) : '',
    unbaselined,
    finishSource: lastRow?.finishSource || 'project',
    finishMilestone: fm || null,
    finishWarning,
    noBaseline: !latest,
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const fmtDate = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''))
  return m ? `${m[3]}-${MONTHS[Number(m[2]) - 1]}-${m[1]}` : ''
}

/** One plain sentence for the latest report date (and the baseline changes since the first one). */
export function summaryLine(m, unit, { changes = [], first = null } = {}) {
  const parts = []
  if (m.svt !== null && m.spit !== null) {
    const d = Math.round(Math.abs(m.svt))
    parts.push(d === 0 ? `On schedule (SPI(t) ${m.spit.toFixed(2)}).`
      : `${d} work day${d === 1 ? '' : 's'} ${m.svt < 0 ? 'behind' : 'ahead'} (SPI(t) ${m.spit.toFixed(2)}).`)
  } else if (m.at === 0) {
    parts.push('Not started by its baseline yet.')
  }
  if (m.projectedFinish) parts.push(`Projected finish ${fmtDate(m.projectedFinish)} against baseline ${fmtDate(m.baselineFinish)}.`)
  if (m.vac !== null && m.bac) {
    const pct = Math.round((-m.vac / m.bac) * 100)
    const what = unit === 'cost' ? 'Forecast cost' : 'Forecast hours'
    parts.push(pct === 0 ? `${what} on budget.` : `${what} ${Math.abs(pct)}% ${pct > 0 ? 'over' : 'under'} budget.`)
  }
  const low = [['SPI', m.spi], ['SPI(t)', m.spit], ['CPI', m.cpi]].filter(([, v]) => v !== null && v < INDEX_RED).map(([n]) => n)
  if (low.length) parts.push(`${low.join(', ')} below 0.90.`)
  if (changes.length && first) {
    const lastChange = changes[changes.length - 1]
    const when = lastChange.date ? fmtDate(lastChange.date) : `between ${fmtDate(lastChange.between[0])} and ${fmtDate(lastChange.between[1])}`
    const u = unit === 'cost' ? '' : ' h'
    const bacDelta = r2(m.bac - first.bac)
    const finDelta = workDaysBetween(first.baselineFinish, m.baselineFinish)
    parts.push(`Re-baselined ${changes.length} time${changes.length === 1 ? '' : 's'} (latest ${when}): BAC ${signed(bacDelta)}${u}, finish ${signed(finDelta)} work days.`)
  }
  return parts.join(' ')
}

/** The table's columns, for the page and the Excel sheet: [key, heading, kind, hover text]. */
export const EV_COLUMNS = Object.freeze([
  ['reportDate', 'Report Date', 'date', 'The status date of the pubset when the snapshot was captured (apStatusDate)'],
  ['label', 'Label', 'text', 'The label typed in the capture popup'],
  ['baselineTakenOn', 'Baseline set', 'date', 'When the baseline in effect (BL01) was set; empty for snapshots taken before this was kept'],
  ['bac', 'BAC', 'amount', "Budget at completion: the Project's baseline in effect on that date"],
  ['bacChange', 'BAC change', 'amount', 'BAC change since the previous report date (a baseline change)'],
  ['pv', 'PV', 'amount', 'Planned value: the baseline planned to be done by the report date (the PV curve at that date)'],
  ['ev', 'EV', 'amount', "Earned value = BAC x the Project's % complete"],
  ['ac', 'AC', 'amount', "The Project's actual hours or cost (rolled up in the app)"],
  ['sv', 'SV', 'amount', 'Schedule variance = EV - PV'],
  ['spi', 'SPI', 'index', 'Schedule performance index = EV / PV'],
  ['cv', 'CV', 'amount', 'Cost variance = EV - AC'],
  ['cpi', 'CPI', 'index', 'Cost performance index = EV / AC'],
  ['esDate', 'ES date', 'date', 'Earned schedule: the date by which the plan expected the work earned so far'],
  ['svt', 'SV(t) days', 'days', 'Schedule variance in work days = ES - AT (negative = behind)'],
  ['spit', 'SPI(t)', 'index', 'Time-based schedule index = ES / AT'],
  ['projectedFinish', 'Projected finish', 'date', 'Earned Schedule forecast: baseline start + planned duration / SPI(t)'],
  ['forecastFinish', 'Forecast finish', 'date', "The Project Finish milestone's current date (the Project bar's forecast finish when there is no milestone)"],
  ['baselineFinish', 'Baseline finish', 'date', "The Project Finish milestone's baseline date in effect on that date (the Project's baseline finish when there is no milestone)"],
  ['finishSource', 'Finish from', 'text', 'milestone = the Project Finish milestone; project = the Project bar (no baselined milestone in that snapshot)'],
  ['finishChangeDays', 'Finish change (days)', 'days', 'Baseline finish change since the previous report date, in work days'],
  ['eac', 'EAC', 'amount', 'Estimate at completion = BAC / CPI'],
  ['vac', 'VAC', 'amount', 'Variance at completion = BAC - EAC'],
  ['tcpi', 'TCPI', 'index', 'To-complete index = (BAC - EV) / (BAC - AC)'],
  ['pctPlanned', '% planned', 'pct', 'PV / BAC'],
  ['pctEarned', '% earned', 'pct', "EV / BAC (= the Project's % complete)"],
])
