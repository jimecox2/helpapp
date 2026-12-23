// Data of the Portfolio Detail Report, the rules of the tbrun report (tbrunp scripts/reports/portfolioDetailReport.js
// and tbComprehensivePortfolioReport.js). The score cards are in portfolioScorecards.js.
//
// Different from the app on purpose:
// - Financial tables add up Projects only (the app adds every row with the same tag, so a tagged task counts twice).
// - Baseline is blCost (the app reads bltbCost, which no row has, so its Baseline is always $0).
// - Strategic Alignment adds up the projects OF a strategy (the app adds up all the others).
// - A variance compares only the projects that have a budget (or a baseline).
// - Risks without a score are "not assessed", never "low"; the risk bands are the ones of riskScoring.js.
// Pure functions. Tests: tests/report-portfolio.mjs
import { getRiskBand } from '@/lib/reports/riskScoring'
import { activeProjects, finalScore } from '@/lib/reports/portfolioScorecards'

const num = v => parseFloat(v) || 0
const sum = (list, field) => list.reduce((t, r) => t + num(r[field]), 0)
const text = v => (v === null || v === undefined || v === 'na' || v === 'null' ? '' : String(v).trim())
const time = v => { const t = v ? new Date(v).getTime() : NaN; return Number.isFinite(t) ? t : null }
const days = (from, to) => (time(from) === null || time(to) === null ? null : Math.round((time(to) - time(from)) / 86400000))
const byOrder = (a, b) => String(a.tbHierarchyOrder || '').localeCompare(String(b.tbHierarchyOrder || ''), undefined, { numeric: true })

/**
 * One entry per Portfolio of every pubset with all rows under it. When the source has more than one portfolio, or
 * projects outside any, an entry over the whole source comes first (no portfolio row, so no card or commentary).
 * @returns {{ tbID, tbName, bar: Object|null, groups: Object[], rows: Object[] }[]}
 */
export function portfoliosOf(groups) {
  const list = groups.flatMap(group => {
    const byId = new Map(group.rows.map(r => [String(r.tbID), r]))
    const portfolioOf = row => { let r = row; for (let i = 0; r && i < 10 && r.tbType !== 'Portfolio'; i++) r = byId.get(String(r.tbSelfKey2)); return r }
    return group.rows.filter(r => r.tbType === 'Portfolio').sort(byOrder)
      .map(bar => ({ tbID: String(bar.tbID), tbName: text(bar.tbName) || String(bar.tbID), bar, groups: [group], rows: group.rows.filter(r => portfolioOf(r) === bar) }))
  })
  const all = groups.flatMap(g => g.rows)
  const covered = new Set(list.flatMap(p => p.rows))
  const whole = list.length !== 1 || all.some(r => r.tbType === 'Project' && !covered.has(r))
  return whole && all.some(r => r.tbType === 'Project') ? [{ tbID: '', tbName: 'All portfolios', bar: null, groups, rows: all }, ...list] : list
}

const isProject = r => r.tbType === 'Project'
const health = r => text(r.tbMDHealthOverall).toLowerCase()

/** The row over a bar's project, for the Project column. */
export function projectNamer(rows) {
  const byId = new Map(rows.map(r => [String(r.tbID), r]))
  return row => {
    let r = row
    for (let i = 0; r && i < 10 && !isProject(r); i++) r = byId.get(String(r.tbSelfKey2))
    return r?.tbName || text(row.tbL2) || 'Unknown Project'
  }
}

const percentOf = (part, whole) => (whole ? part / whole * 100 : 0)
function money(name, projects, allBudget) {
  const budget = sum(projects, 'tbBudgetCost')
  const baseline = sum(projects, 'blCost')
  const forecast = sum(projects, 'tbCost')
  // Forecast against budget of the projects that have a budget, and the same for the baseline
  const over = field => { const have = projects.filter(p => num(p[field]) > 0); return percentOf(sum(have, 'tbCost') - sum(have, field), sum(have, field)) }
  const budgetPct = over('tbBudgetCost')
  const baselinePct = over('blCost')
  return {
    name, count: projects.length, budget, baseline, forecast, budgetPct, baselinePct, share: percentOf(budget, allBudget),
    status: budgetPct > 5 || baselinePct > 5 ? 'Red' : budgetPct > 0 || baselinePct > 0 ? 'Yellow' : 'Green',
  }
}

export function financialSummary(rows) {
  const projects = rows.filter(isProject)
  const started = projects.filter(p => text(p.tbMDStatus).toLowerCase() === 'in progress')
  const isNew = projects.filter(p => p.tbMDStatus === 'New')
  const approved = isNew.filter(p => p.tbMDState === 'Approved')
  const proposed = isNew.filter(p => p.tbMDState !== 'Approved')
  return [
    money('"In Progress" projects', started), money('"New" and approved projects', approved), money('"New" and not approved projects', proposed),
    { ...money('Total Portfolio Investment', [...started, ...isNew]), total: true },
  ]
}

/** Budget, baseline and forecast per value of a field (tbMDInvestmentInitiative, tbMDInvestmentStrategy). */
export function financialsBy(rows, field) {
  const projects = rows.filter(r => isProject(r) && text(r[field]))
  const all = sum(projects, 'tbBudgetCost')
  const names = [...new Set(projects.map(p => text(p[field])))].sort()
  return names.length ? [...names.map(n => money(n, projects.filter(p => text(p[field]) === n), all)), { ...money('Total', projects, all), total: true }] : []
}

export function healthCounts(rows) {
  const projects = rows.filter(isProject)
  const count = c => projects.filter(p => health(p).includes(c)).length
  const [green, yellow, red] = ['green', 'yellow', 'red'].map(count)
  return { green, yellow, red, notAssessed: projects.length - green - yellow - red, total: projects.length }
}

/** Immediate priority and yellow or red overall health, red first. */
export function criticalProjects(rows) {
  return rows.filter(r => isProject(r) && r.tbMDPriority === 'Immediate' && /yellow|red/.test(health(r)))
    .map(row => ({
      row, budget: num(row.tbBudgetCost), cost: num(row.tbCost), overBudget: percentOf(num(row.tbCost) - num(row.tbBudgetCost), num(row.tbBudgetCost)),
      daysLate: Math.max(days(row.blStart, row.tbStart) ?? 0, days(row.blFinish, row.tbFinish) ?? 0), baselined: time(row.blFinish) !== null,
    }))
    .sort((a, b) => health(b.row).includes('red') - health(a.row).includes('red'))
}

const showIn = value => {
  if (Array.isArray(value)) return value.flatMap(v => String(v).split(',')).map(v => v.trim())
  const s = text(value)
  try { if (s.startsWith('[')) return JSON.parse(s).flatMap(v => String(v).split(',')).map(v => v.trim()) } catch { /* plain text */ }
  return s.split(',').map(v => v.trim())
}

/** Bars tagged with `tag` in Show In, by baseline finish, with how late they are. */
export function taggedBars(rows, tag, types) {
  return rows.filter(r => types.includes(r.tbType) && showIn(r.tbMDShowIn).includes(tag))
    .sort((a, b) => (time(a.blFinish || a.tbFinish) ?? Infinity) - (time(b.blFinish || b.tbFinish) ?? Infinity))
    .map(row => {
      const late = days(row.blFinish, row.tbFinish)
      return { row, late, status: late === null ? (row.blFinish ? 'No forecast' : 'No baseline') : late > 0 ? `${late} days late` : 'On track', tone: late === null ? 'none' : late > 5 ? 'Red' : late > 0 ? 'Yellow' : 'Green' }
    })
}

const READY = ['Approved', 'Awaiting Approval', 'Requested Approval']
/** Projects of a phase by how ready they are; `waiting` = [label, states] pairs. Others are counted, not listed. */
function readiness(rows, phase, readyLabel, waiting) {
  const projects = rows.filter(r => isProject(r) && r.tbMDPhase === phase)
  const labelOf = p => (p.tbMDHealth === 'Blocked' ? 'Blocked' : waiting.find(([, states]) => states.includes(p.tbMDState))?.[0] || (READY.includes(p.tbMDState) ? readyLabel : 'Other'))
  const labels = [readyLabel, ...waiting.map(w => w[0]), 'Blocked', 'Other']
  const list = projects.map(row => ({ row, label: labelOf(row) }))
    .sort((a, b) => labels.indexOf(a.label) - labels.indexOf(b.label) || (time(a.row.tbStart) ?? Infinity) - (time(b.row.tbStart) ?? Infinity))
  return { total: projects.length, counts: labels.map(label => ({ label, count: list.filter(p => p.label === label).length })).filter(c => c.label !== 'Other' || c.count), list }
}
export const approvedNotStarted = rows => readiness(rows, 'Planning', 'Ready to start', [['Awaiting information', ['Requested', 'Awaiting Input']]])
export const proposals = rows => readiness(rows, 'Initiating', 'Ready for planning', [['Awaiting input', ['Awaiting Input']], ['Awaiting review', ['Awaiting Review']]])

/** People and defined capacity per role, from the one resource pool. */
export function poolByRole(resources) {
  const roles = new Map()
  for (const r of resources) {
    const name = text(r.tbResPrimaryRole) || 'No role'
    if (!roles.has(name)) roles.set(name, { name, people: 0, capacity: 0 })
    if (r.tbResLabourType === 'Human') roles.get(name).people++
    else if (r.tbResLabourType === 'Generic') roles.get(name).capacity += parseInt(r.tbResQuantity) || 0
  }
  return [...roles.values()].filter(r => r.people || r.capacity).map(r => ({
    ...r, ratio: r.capacity ? Math.round(r.people / r.capacity * 100) : null,
    status: !r.people ? 'Unstaffed' : !r.capacity ? 'No capacity set' : r.people / r.capacity < 0.3 && r.capacity > 2 ? 'Understaffed' : 'Balanced',
  })).sort((a, b) => b.people - a.people || a.name.localeCompare(b.name))
}

/** Allocated hours per project, role or resource, most first. */
export function allocatedHours(rows, by) {
  const nameOf = { project: projectNamer(rows), role: r => text(r.tbMDPrimaryRole) || 'Unassigned', resource: r => text(r.tbOwner) || 'Unassigned' }[by]
  const groups = new Map()
  for (const a of rows.filter(r => r.tbType === 'Allocation')) {
    const name = nameOf(a)
    const g = groups.get(name) || groups.set(name, { name, work: 0, done: 0, left: 0, count: 0 }).get(name)
    g.work += num(a.tbWork); g.done += num(a.tbAWork); g.left += num(a.tbWorkRemaining); g.count++
  }
  return [...groups.values()].sort((a, b) => b.work - a.work)
}

const LEVEL = { extreme: 'high', high: 'high', moderate: 'medium', low: 'low', notAssessed: 'notAssessed' }
export const riskLevel = risk => LEVEL[getRiskBand(num(risk.tbMDScore)).key]
function levels(name, risks) {
  const c = { name, high: 0, medium: 0, low: 0, notAssessed: 0, total: risks.length }
  risks.forEach(r => c[riskLevel(r)]++)
  return { ...c, exposure: risks.length ? Math.round((c.high + c.medium) / risks.length * 100) : 0 }
}

export function riskProfile(rows) {
  const risks = rows.filter(r => r.tbSubType === 'Risk')
  const projectOf = projectNamer(rows)
  const by = nameOf => [...new Set(risks.map(nameOf))].map(name => levels(name, risks.filter(r => nameOf(r) === name)))
  return {
    summary: levels('All risks', risks),
    byProject: by(projectOf).sort((a, b) => b.exposure - a.exposure || b.total - a.total),
    byCategory: by(r => text(r.tbMDRiskCategory) || 'Uncategorized').sort((a, b) => b.total - a.total),
    byMitigation: by(r => text(r.tbMDMitigationStatus) || 'Not started').sort((a, b) => b.total - a.total),
    top: risks.filter(r => num(r.tbMDScore) > 0).sort((a, b) => num(b.tbMDScore) - num(a.tbMDScore)).slice(0, 5),
    key: risks.filter(r => showIn(r.tbMDShowIn).includes('Key Risks')).sort((a, b) => num(b.tbMDScore) - num(a.tbMDScore)),
  }
}

/** Active projects with their scores, best final score (60 % strategic value, 40 % ability to execute) first. */
export const alignment = rows => activeProjects(rows).map(row => ({ row, final: finalScore(row) })).sort((a, b) => b.final - a.final)
