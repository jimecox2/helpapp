// lib/trend/earnedValue.js — Earned Value of one Project across its trend snapshots (Jim, 16 Dec 2026).
// Pure: no fetch, no Strapi. Used by /api/trend/ev; tested by tests/trend-ev.mjs.
// Plan: tbcdn `markdown/Design Docs/Project Trends Earned Value Report Plan.md`.
//
// Standards: ANSI/PMI 19-006-2019, SAE EIA-748, ISO 21508; time-based forecast by Earned Schedule (Lipke).
//   BAC  budget at completion   sum of the leaf bars' baseline (hours or cost)
//   PV   planned value          each leaf's baseline spread evenly over its baseline work days, summed to the date
//   EV   earned value           each leaf's baseline x its % complete, summed
//   AC   actual                 the same leaves' actual hours or cost
//   SV = EV - PV, SPI = EV / PV, CV = EV - AC, CPI = EV / AC, EAC = BAC / CPI, ETC = EAC - AC, VAC = BAC - EAC,
//   TCPI = (BAC - EV) / (BAC - AC)
//   ES   earned schedule        work days from baseline start at which PV equalled EV
//   AT   actual time            work days from baseline start to the report date
//   SV(t) = ES - AT, SPI(t) = ES / AT, IEAC(t) = PD / SPI(t); projected finish = baseline start + IEAC(t) work days
// Work days are Monday to Friday (a snapshot carries no holiday calendar), the same rule as finish_variance_days.
// Leaves: the bars under the Project (by hierarchy_id) with no child of their own; Allocations (L5) are left out so
// every snapshot is measured the same way whether or not it kept them.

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
  return { project, leaves: leaves.length ? leaves : [project] }
}

const FIELDS = { hours: { bl: 'baseline_hours', ac: 'actual_hours' }, cost: { bl: 'baseline_cost', ac: 'actual_cost' } }

/** Leaves split into those with a baseline (dates and a value) and those without. */
function baselined(leaves, unit) {
  const f = FIELDS[unit]
  const ok = []
  const none = []
  for (const b of leaves) {
    const s = validIso(b.baseline_start)
    const e = validIso(b.baseline_finish)
    const v = num(b[f.bl])
    if (s && e && v !== null) ok.push({ bar: b, start: s <= e ? s : e, finish: s <= e ? e : s, value: v })
    else none.push(b)
  }
  return { ok, none }
}

/**
 * The plan of one baseline: its work days and PV through the end of each one.
 * @returns {{ start, finish, days: string[], cum: number[], bac: number }}  cum[0] = 0, cum[k] = PV through days[k-1]
 */
export function planOf(items) {
  if (!items.length) return null
  const start = items.reduce((m, x) => (x.start < m ? x.start : m), items[0].start)
  const finish = items.reduce((m, x) => (x.finish > m ? x.finish : m), items[0].finish)
  const days = workDayList(start, finish)
  if (!days.length) days.push(workDayNumber(start, 1))
  const index = new Map(days.map((d, i) => [d, i]))
  const daily = new Array(days.length).fill(0)
  for (const x of items) {
    if (!x.value) continue
    let own = workDayList(x.start, x.finish)
    if (!own.length) own = [workDayNumber(x.start, 1)]   // a weekend-only bar is planned on the next work day
    const each = x.value / own.length
    for (const d of own) {
      const i = index.has(d) ? index.get(d) : days.length - 1
      daily[i] += each
    }
  }
  const cum = [0]
  for (const v of daily) cum.push(cum[cum.length - 1] + v)
  return { start, finish, days, cum, bac: cum[cum.length - 1] }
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
  if (ev >= plan.cum[pd]) return pd
  let k = 0
  while (k < pd && plan.cum[k + 1] <= ev) k++
  const step = plan.cum[k + 1] - plan.cum[k]
  return step > 0 ? k + (ev - plan.cum[k]) / step : k
}

/** PV at the end of each week (Friday) of the plan, plus its first and last day: the S curve. */
export function pvCurve(plan) {
  if (!plan) return []
  const out = [{ date: plan.days[0], pv: r2(plan.cum[1]) }]
  plan.days.forEach((d, i) => {
    if (i > 0 && (new Date(utc(d)).getUTCDay() === 5 || i === plan.days.length - 1)) out.push({ date: d, pv: r2(plan.cum[i + 1]) })
  })
  return out
}

/** One snapshot's measures for the project. */
export function measure(snapshot, projectId, unit) {
  const { project, leaves } = projectLeaves(snapshot.bars || [], projectId)
  if (!project) return null
  const { ok, none } = baselined(leaves, unit)
  const plan = planOf(ok)
  const reportDate = snapshot.report_date
  const head = {
    reportDate, label: snapshot.label || '', snapshotId: snapshot.documentId || '',
    forecastFinish: validIso(project.forecast_finish), actualFinish: validIso(project.actual_finish),
    projectBaseline: num(project[FIELDS[unit].bl]), unbaselined: none.map(b => ({ tbId: b.tb_id, name: b.bar_name, type: b.tb_type })),
  }
  if (!plan || !(plan.bac > 0)) return { ...head, noBaseline: true }

  const ev = ok.reduce((s, x) => s + x.value * Math.min(Math.max(num(x.bar.percent_complete) || 0, 0), 100) / 100, 0)
  const ac = ok.reduce((s, x) => s + (num(x.bar[FIELDS[unit].ac]) || 0), 0)
  const at = daysElapsed(plan, reportDate)
  const pv = plan.cum[at]
  const pd = plan.days.length
  const es = earnedSchedule(plan, ev)
  const spit = at > 0 ? es / at : null
  const complete = ev >= plan.bac - 1e-9
  let projected = null
  if (complete) projected = head.actualFinish || head.forecastFinish
  else if (spit && spit > 0) projected = workDayNumber(plan.start, Math.max(1, Math.round(pd / spit)))
  const cpi = div(ev, ac)
  const eac = cpi ? plan.bac / cpi : null
  return {
    ...head,
    baselineStart: plan.start, baselineFinish: plan.finish, plannedDays: pd,
    bac: r2(plan.bac), pv: r2(pv), ev: r2(ev), ac: r2(ac),
    sv: r2(ev - pv), spi: r2(div(ev, pv)), cv: r2(ev - ac), cpi: r2(cpi),
    es: r2(es), esDate: es > 0 ? plan.days[Math.min(pd, Math.ceil(es)) - 1] : null, at,
    svt: r2(es - at), spit: r2(spit), ieact: spit ? r2(pd / spit) : null, projectedFinish: projected,
    eac: r2(eac), etc: eac === null ? null : r2(eac - ac), vac: eac === null ? null : r2(plan.bac - eac),
    tcpi: plan.bac - ac > 0 ? r2((plan.bac - ev) / (plan.bac - ac)) : null,
    pctPlanned: r2((pv / plan.bac) * 100), pctEarned: r2((ev / plan.bac) * 100),
    _plan: plan,
  }
}

/**
 * The whole report for one project.
 * @param {object[]} snapshots  whole snapshots of one pubset (any order)
 * @param {string} projectId    the Project's tb_id
 * @param {'hours'|'cost'} unit
 * @returns {{ rows, curve, latest, summary, unbaselined, noBaseline }}
 */
export function earnedValueReport(snapshots, projectId, unit) {
  const ordered = [...snapshots].sort((a, b) => String(a.report_date).localeCompare(String(b.report_date)))
  const rows = []
  let prevKey = null
  for (const s of ordered) {
    const m = measure(s, projectId, unit)
    if (!m) continue
    const key = m.noBaseline ? null : `${m.bac}|${m.baselineStart}|${m.baselineFinish}`
    m.rebaselined = !!(key && prevKey && key !== prevKey)
    if (key) prevKey = key
    rows.push(m)
  }
  const measured = rows.filter(r => !r.noBaseline)
  const latest = measured[measured.length - 1] || null
  const curve = latest ? pvCurve(latest._plan) : []
  const unbaselined = rows.length ? rows[rows.length - 1].unbaselined : []
  for (const r of rows) { delete r._plan; delete r.unbaselined }
  return {
    rows,
    curve,
    latest,
    summary: latest ? summaryLine(latest, unit) : '',
    unbaselined,
    noBaseline: !latest,
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const fmtDate = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''))
  return m ? `${m[3]}-${MONTHS[Number(m[2]) - 1]}-${m[1]}` : ''
}

/** One plain sentence for the latest report date. */
export function summaryLine(m, unit) {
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
  return parts.join(' ')
}

/** The table's columns, for the page and the Excel sheet: [key, heading, kind, hover text]. */
export const EV_COLUMNS = Object.freeze([
  ['reportDate', 'Report Date', 'date', 'The status date of the pubset when the snapshot was captured (apStatusDate)'],
  ['label', 'Label', 'text', 'The label typed in the capture popup'],
  ['bac', 'BAC', 'amount', 'Budget at completion: the baseline of the bars below the Project'],
  ['pv', 'PV', 'amount', 'Planned value: baseline planned to be done by the report date'],
  ['ev', 'EV', 'amount', 'Earned value: baseline x % complete, summed'],
  ['ac', 'AC', 'amount', 'Actual hours or cost of the same bars'],
  ['sv', 'SV', 'amount', 'Schedule variance = EV - PV'],
  ['spi', 'SPI', 'index', 'Schedule performance index = EV / PV'],
  ['cv', 'CV', 'amount', 'Cost variance = EV - AC'],
  ['cpi', 'CPI', 'index', 'Cost performance index = EV / AC'],
  ['esDate', 'ES date', 'date', 'Earned schedule: the date by which the plan expected the work earned so far'],
  ['svt', 'SV(t) days', 'days', 'Schedule variance in work days = ES - AT (negative = behind)'],
  ['spit', 'SPI(t)', 'index', 'Time-based schedule index = ES / AT'],
  ['projectedFinish', 'Projected finish', 'date', 'Earned Schedule forecast: baseline start + planned duration / SPI(t)'],
  ['forecastFinish', 'App forecast finish', 'date', "The Project bar's own forecast finish in the app"],
  ['baselineFinish', 'Baseline finish', 'date', 'The last baseline finish of the bars below the Project'],
  ['eac', 'EAC', 'amount', 'Estimate at completion = BAC / CPI'],
  ['vac', 'VAC', 'amount', 'Variance at completion = BAC - EAC'],
  ['tcpi', 'TCPI', 'index', 'To-complete index = (BAC - EV) / (BAC - AC)'],
  ['pctPlanned', '% planned', 'pct', 'PV / BAC'],
  ['pctEarned', '% earned', 'pct', 'EV / BAC'],
])
