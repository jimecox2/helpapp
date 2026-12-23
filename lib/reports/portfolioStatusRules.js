// Copy of tbrunp scripts/reports/portfolioStatusRules.js
// Numbers of the Portfolio Status report (tbComprehensivePortfolioReport.js). helpapp lib/reports/portfolioStatusRules.js
// is a copy for Timebars Cloud: change both.
//
// - Money is added up over Projects only: a project already holds the totals of its tasks.
// - A variance compares only the projects that have a budget (or a baseline).
// - Risks without a score are "not assessed", never "low"; the bands are the ones of riskScoring.js.
// Pure functions. Tests: tests/portfolioStatusRules.test.mjs
import { getRiskBand } from './riskScoring.js'

const num = v => parseFloat(v) || 0
const sum = (list, field) => list.reduce((t, r) => t + num(r[field]), 0)
const text = v => (v === null || v === undefined || v === 'na' || v === 'null' ? '' : String(v).trim())
export const isProject = r => r.tbType === 'Project'

/** The Project row a bar sits under (itself, when it is one), or undefined. */
export function projectFinder(rows) {
  const byId = new Map(rows.map(r => [String(r.tbID), r]))
  return row => {
    let r = row
    for (let i = 0; r && i < 10 && !isProject(r); i++) r = byId.get(String(r.tbSelfKey2))
    return r && isProject(r) ? r : undefined
  }
}

const percentOf = (part, whole) => (whole ? part / whole * 100 : 0)
function money(name, projects, allBudget) {
  const budget = sum(projects, 'tbBudgetCost')
  const baseline = sum(projects, 'blCost')
  const forecast = sum(projects, 'tbCost')
  // Forecast against budget of the projects that have a budget, and the same for the baseline
  const over = field => { const have = projects.filter(p => num(p[field]) > 0); return sum(have, 'tbCost') - sum(have, field) }
  const of = field => sum(projects.filter(p => num(p[field]) > 0), field)
  const budgetVariance = over('tbBudgetCost')
  const baselineVariance = over('blCost')
  const budgetPct = percentOf(budgetVariance, of('tbBudgetCost'))
  const baselinePct = percentOf(baselineVariance, of('blCost'))
  return {
    name, count: projects.length, budget, baseline, forecast, budgetVariance, baselineVariance, budgetPct, baselinePct, share: percentOf(budget, allBudget),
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

/** Budget, baseline and forecast per value of a field (tbMDInvestmentInitiative, tbMDInvestmentStrategy), total last. */
export function financialsBy(rows, field) {
  const projects = rows.filter(r => isProject(r) && text(r[field]))
  const all = sum(projects, 'tbBudgetCost')
  const names = [...new Set(projects.map(p => text(p[field])))].sort()
  return names.length ? [...names.map(n => money(n, projects.filter(p => text(p[field]) === n), all)), { ...money('Total', projects, all), total: true }] : []
}

const LEVEL = { extreme: 'high', high: 'high', moderate: 'medium', low: 'low', notAssessed: 'notAssessed' }
export const riskLevel = risk => LEVEL[getRiskBand(num(risk.tbMDScore)).key]

/** Risks counted by level; exposure = the share that is high or medium, in percent. */
export function riskLevels(name, risks) {
  const c = { name, high: 0, medium: 0, low: 0, notAssessed: 0, total: risks.length }
  risks.forEach(r => c[riskLevel(r)]++)
  return { ...c, exposure: risks.length ? Math.round((c.high + c.medium) / risks.length * 100) : 0 }
}
