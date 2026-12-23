// The eight PPM Analysis Score Cards of a portfolio, the rules of tbrunp scripts/ppm/ppmScoreCard.js as data
// instead of HTML. Same numbers as the app: tests/report-portfolio.mjs runs the tbrunp code next to it.
// Pure functions. Each card: { key, title, columns, rows: string[][], total: string[], kpi: { label, tone } }.
import { getRiskBand } from '@/lib/reports/riskScoring'
import { projectFinder } from '@/lib/reports/portfolioStatusRules'

const num = v => parseFloat(v) || 0
const pct = (part, whole) => `${whole > 0 ? (part / whole * 100).toFixed(1) : 0}%`
const total = (list, of) => list.reduce((t, x) => t + of(x), 0)
export const shortMoney = v => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1000 ? `$${(v / 1000).toFixed(0)}K` : `$${v.toFixed(0)}`)
const hours = v => (v >= 1000 ? `${(v / 1000).toFixed(1)}K hrs` : `${Math.round(v)} hrs`)
const clamp = v => Math.max(0, Math.min(100, v)).toFixed(1)

const budgetOf = p => num(p.tbBudgetCost) || num(p.tbCost)
export const strategicScore = p => num(p.tbMDPriorityStrategic)
export const executeScore = p => num(p.tbMDCostbarsScore)
export const finalScore = p => strategicScore(p) * 0.6 + executeScore(p) * 0.4

const notDone = r => r.tbType === 'Project' && r.tbMDStatus !== 'Closed' && r.tbMDStatus !== 'Rejected'
export const activeProjects = rows => rows.filter(r => notDone(r) && r.tbMDPhase !== 'Closing')

const RANGES = [['veryHigh', 80], ['high', 60], ['medium', 40], ['low', 20], ['veryLow', 0]]
const RANGE_LABELS = { veryHigh: 'Very High (80-100)', high: 'High (60-79)', medium: 'Medium (40-59)', low: 'Low (20-39)', veryLow: 'Very Low (0-19)' }
const rangeOf = score => (score > 0 ? RANGES.find(([, min]) => score >= min)[0] : 'none')
const byRange = (list, score) => Object.fromEntries([...RANGES.map(([k]) => k), 'none'].map(k => [k, list.filter(x => rangeOf(score(x)) === k)]))
const average = (list, score) => {
  const scored = list.map(score).filter(s => s > 0)
  return scored.length ? (total(scored, s => s) / scored.length).toFixed(1) : '0'
}
/** 100 less the distance from the ideal shares, less a penalty for what has no score. */
const againstIdeal = (share, ideal, penalty) =>
  clamp(100 - total(Object.keys(ideal), k => Math.abs(share(k) - ideal[k])) * 100 - share('none') * penalty)

const kpi = (label, tone) => ({ label, tone })
const graded = (score, [excellent, good, fair] = [75, 60, 40]) =>
  score >= excellent ? kpi('Excellent', 'green') : score >= good ? kpi('Good', 'green') : score >= fair ? kpi('Fair', 'yellow') : kpi('Poor', 'red')

function scoreCard(key, title, rangeColumn, projects, score) {
  const groups = byRange(projects, score)
  const budget = total(projects, budgetOf)
  const balance = projects.length ? againstIdeal(k => groups[k].length / projects.length, { veryHigh: 0.15, high: 0.3, medium: 0.4, low: 0.1, veryLow: 0.05 }, 50) : '0'
  return {
    key, title, columns: [rangeColumn, 'Projects', '% of Projects', 'Total Budget', '% of Budget'],
    rows: Object.entries(groups).map(([k, list]) => [RANGE_LABELS[k] || 'Not Assessed', String(list.length), pct(list.length, projects.length), shortMoney(total(list, budgetOf)), pct(total(list, budgetOf), budget)]),
    total: ['Portfolio Balance KPI', String(projects.length), `Avg: ${average(projects, score)}`, `Score: ${balance}/100`], kpi: graded(balance),
  }
}

/** Share of the strategic value per value of a field, biggest first. */
function shares(projects, field) {
  const all = total(projects, finalScore)
  const names = [...new Set(projects.map(p => p[field] || 'Not Specified'))]
  return names.map(name => {
    const list = projects.filter(p => (p[field] || 'Not Specified') === name)
    const score = total(list, finalScore)
    return { name, count: list.length, score, percent: all > 0 ? (score / all * 100).toFixed(1) : '0' }
  }).sort((a, b) => b.score - a.score)
}

function shareCard(key, title, projects, field, limit) {
  const list = shares(projects, field)
  const top = Number(list[0]?.percent)
  return {
    key, title, columns: [title, 'Projects', 'Strategic Value (%)', 'Total Score'],
    rows: list.slice(0, limit).map(s => [s.name, String(s.count), `${s.percent}%`, s.score.toFixed(1)]),
    total: ['Portfolio Balance KPI', String(projects.length), '100.0%', ''],
    kpi: !total(projects, finalScore) ? kpi('No Data', 'red') : list.length === 1 ? kpi('Limited', 'yellow')
      : top > 60 ? kpi('Concentrated', 'red') : top > 40 ? kpi('Moderate', 'yellow') : kpi('Balanced', 'green'),
  }
}

function objectivesCard(projects) {
  const names = ['Run the Business', 'Grow the Business', 'Transform the Business']
  const lists = [...names.map(n => projects.filter(p => p.tbMDInvestmentObjective === n)), projects.filter(p => !names.includes(p.tbMDInvestmentObjective))]
  const all = total(projects, finalScore)
  const percents = lists.map(l => pct(total(l, finalScore), all))
  const three = percents.slice(0, 3).map(parseFloat)
  return {
    key: 'objective', title: 'Investment Objectives', columns: ['Category', 'Run', 'Grow', 'Transform', 'Not Assessed'],
    rows: [['Projects (Count)', ...lists.map(l => String(l.length))], ['Strategic Value (%)', ...percents]], total: null,
    kpi: all === 0 ? kpi('No Data', 'red') : three.some(p => p === 0 || p > 60) ? kpi('Poor', 'red') : three.some(p => p < 10) ? kpi('Fair', 'yellow') : kpi('Good', 'green'),
  }
}

function riskCard(rows) {
  const card = { key: 'risk', title: 'Risk Balance', columns: ['Priority Level', 'Risk Count', '% of Risks', 'Avg Risk Score', 'Projects at Risk'] }
  const projects = rows.filter(notDone)
  const risks = rows.filter(r => r.tbSubType === 'Risk')
  if (!risks.length) return { ...card, rows: [], empty: 'No risk data available for analysis.' }
  const priority = new Map(projects.map(p => [p.tbID, strategicScore(p)]))
  const projectOf = projectFinder(rows)
  const parent = r => projectOf(r)?.tbID
  const groups = byRange(risks, r => priority.get(parent(r)) || 0)
  const parents = new Set(risks.map(parent).filter(id => priority.has(id)))
  const atRisk = byRange(projects.filter(p => parents.has(p.tbID)), strategicScore)
  const scored = risks.filter(r => num(r.tbMDScore) > 0)
  const avg = scored.length ? total(scored, r => num(r.tbMDScore)) / scored.length : 0
  const inBand = key => scored.filter(r => getRiskBand(num(r.tbMDScore)).key === key).length
  const critical = inBand('extreme') / risks.length * 100
  const coverage = projects.length ? parents.size / projects.length * 100 : 0
  const important = (groups.veryHigh.length + groups.high.length) / risks.length * 100
  const score = clamp(100 - (avg >= 15 ? 30 : avg >= 10 ? 15 : avg >= 5 ? 5 : 0) - (critical > 20 ? 25 : critical > 10 ? 10 : 0)
    - (coverage < 50 ? 20 : coverage < 75 ? 10 : 0) - (important > 60 ? 20 : important > 40 ? 10 : 0))
  const labels = { veryHigh: 'Very High Priority', high: 'High Priority', medium: 'Medium Priority', low: 'Low Priority', veryLow: 'Very Low Priority', none: 'No Priority Set' }
  return {
    ...card,
    rows: Object.entries(groups).map(([k, list]) => {
      const assessed = list.filter(r => num(r.tbMDScore) > 0)
      const mean = assessed.length ? total(assessed, r => num(r.tbMDScore)) / assessed.length : 0
      return [labels[k], String(list.length), pct(list.length, risks.length), mean > 0 ? mean.toFixed(1) : '0', String(atRisk[k].length)]
    }),
    total: ['Portfolio Risk KPI', String(risks.length), `${critical.toFixed(1)}% Critical`, avg.toFixed(1), `Score: ${score}/100`],
    note: `Risk coverage: ${inBand('extreme')} critical, ${inBand('high')} high, ${parents.size} of ${projects.length} projects have risks (${coverage.toFixed(1)}%).`,
    kpi: score >= 75 ? kpi('Low Risk', 'green') : score >= 60 ? kpi('Moderate Risk', 'yellow') : score >= 40 ? kpi('High Risk', 'yellow') : kpi('Critical Risk', 'red'),
  }
}

function resourceCard(projects) {
  const groups = byRange(projects, strategicScore)
  const work = list => total(list, p => num(p.tbWork))
  const all = work(projects)
  const score = all ? againstIdeal(k => work(groups[k]) / all, { veryHigh: 0.35, high: 0.3, medium: 0.2, low: 0.1, veryLow: 0.05 }, 75) : '0'
  return {
    key: 'resource', title: 'Resource Balance', columns: ['Priority Range', 'Projects', '% of Projects', 'Resource Hours', '% of Resources'],
    rows: Object.entries(groups).map(([k, list]) => [RANGE_LABELS[k] || 'No Priority Set', String(list.length), pct(list.length, projects.length), hours(work(list)), pct(work(list), all)]),
    total: ['Resource Allocation KPI', String(projects.length), `Avg Priority: ${average(projects, strategicScore)}`, `Total: ${hours(all)}`, `Score: ${score}/100`], kpi: graded(score),
  }
}

/** Calendar months from start to finish, to the nearest half; null without dates. */
export function monthsOf(p) {
  const days = (new Date(p.tbFinish) - new Date(p.tbStart)) / 86400000
  return p.tbStart && p.tbFinish && Number.isFinite(days) ? Math.round(Math.round(days) / 30.44 * 2) / 2 : null
}

function durationCard(projects) {
  const dated = projects.filter(p => monthsOf(p) !== null)
  const horizons = [
    ['Short-term (0-4 months)', 20, m => m <= 4], ['Medium-term (4-12 months)', 50, m => m > 4 && m <= 12], ['Long-term (12+ months)', 30, m => m > 12],
  ].map(([name, ideal, fits]) => ({ name, ideal, list: dated.filter(p => fits(monthsOf(p))) }))
  const budget = total(dated, budgetOf)
  const priority = total(dated, strategicScore)
  const months = list => (list.length ? (total(list, monthsOf) / list.length).toFixed(1) : '0')
  const score = dated.length ? Math.max(0, 100 - total(horizons, h => Math.abs(h.list.length / dated.length * 100 - h.ideal)) / 2).toFixed(1) : '0'
  const undated = projects.length - dated.length
  return {
    key: 'duration', title: 'Project Duration Balance', columns: ['Time Horizon', 'Projects', 'Avg Duration', 'Budget', 'Priority Score'],
    rows: [
      ...horizons.map(({ name, list }) => [name, `${list.length} (${pct(list.length, dated.length)})`, `${months(list)} months`,
        `${shortMoney(total(list, budgetOf))} (${pct(total(list, budgetOf), budget)})`, `${total(list, strategicScore).toFixed(1)} (${pct(total(list, strategicScore), priority)})`]),
      ...(undated ? [['No Dates Specified', `${undated} (${pct(undated, projects.length)})`, 'N/A', '-', '-']] : []),
    ],
    total: ['Portfolio Balance KPI', `${dated.length} projects`, dated.length ? `${months(dated)} months` : 'N/A', `Score: ${score}/100`], kpi: graded(score, [80, 65, 50]),
  }
}

/** @param {Object[]} rows - every row of the portfolio */
export function scoreCards(rows) {
  const projects = activeProjects(rows)
  return [
    scoreCard('strategic', 'Strategic Priority (SV Score)', 'SV Score Range', projects, strategicScore),
    scoreCard('execute', 'Costbars Score (Ability to Execute)', 'Score Range', projects, executeScore),
    shareCard('strategy', 'Investment Strategy', projects, 'tbMDInvestmentStrategy', 5),
    objectivesCard(projects),
    shareCard('category', 'Investment Category', projects, 'tbMDInvestmentCategory'),
    riskCard(rows),
    resourceCard(projects),
    durationCard(projects),
  ]
}
