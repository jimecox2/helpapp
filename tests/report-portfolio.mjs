// Portfolio Detail Report rules, and the score cards next to the real tbrun code - run with: npm run test:reports
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { approvedNotStarted, criticalProjects, financialsBy, financialSummary, healthCounts, poolByRole, portfoliosOf, proposals, riskProfile, taggedBars, allocatedHours } from '../lib/reports/portfolioDetail.js'
import { scoreCards } from '../lib/reports/portfolioScorecards.js'
import { projectFinder } from '../lib/reports/portfolioStatusRules.js'
import { getRiskBand } from '../lib/reports/riskScoring.js'
import { reportGroups } from '../lib/reports/reportCalendar.js'
import { combine, costbarsPlan, plantAllocations, plantPlan, pool, softwarePlan } from './fixtures/reportPlans.mjs'

const groupsOf = (...pubsets) => reportGroups({ name: 'S', tbmdjoined: combine(...pubsets), tbdocuments: pubsets.map(([id]) => ({ id, name: `Pubset ${id}`, report_date: '16-Dec-2026' })) })
const solo = portfoliosOf(reportGroups({ isConnectedPubset: true, id: 1, name: 'Solo', tbmdjoined: costbarsPlan(), report_date: '16-Dec-2026' }))
assert.deepEqual(solo.map(p => [p.tbID, p.rows.length]), [['PF', costbarsPlan().length]])
const { rows } = solo[0]

// Several portfolios: one card for all first. The same ids in two pubsets stay apart.
const two = portfoliosOf(groupsOf([7, costbarsPlan()], [31, plantPlan()]))
assert.deepEqual(two.map(p => p.tbName), ['All portfolios', 'Growth', 'Plant'])
assert.equal(two[2].rows.length, plantPlan().length)
// A project outside any portfolio is still in the first card
const orphan = portfoliosOf(groupsOf([7, plantPlan().filter(r => r.tbType !== 'Portfolio')]))
assert.deepEqual(orphan.map(p => p.tbName), ['All portfolios'])
assert.deepEqual(portfoliosOf([]), [])

// Projects only: the tagged task A1 (budget 50 000) is not added to its project
const summary = financialSummary(rows)
assert.deepEqual(summary.map(r => [r.count, r.budget, r.baseline, r.forecast, r.status]), [[1, 100000, 110000, 121000, 'Red'], [2, 300000, 300000, 290000, 'Green'], [1, 0, 0, 480000, 'Green'], [4, 400000, 410000, 891000, 'Yellow']])
const digital = financialsBy(rows, 'tbMDInvestmentStrategy')[0]
assert.deepEqual([digital.name, digital.count, digital.budget, digital.share, digital.budgetPct], ['Digital', 2, 100000, 25, 21])

assert.deepEqual(healthCounts(rows), { green: 1, yellow: 0, red: 1, notAssessed: 3, total: 5 })
assert.deepEqual(criticalProjects(rows).map(c => [c.row.tbID, c.overBudget, c.daysLate]), [['P1', 21, 30]])
assert.deepEqual(taggedBars(rows, 'Key Milestones', ['Milestone']).map(m => [m.row.tbID, m.status, m.tone]), [['M1', '30 days late', 'Red']])
assert.equal(taggedBars(rows, 'Key Deliverables', ['Task', 'Milestone'])[0].status, 'No baseline')
assert.deepEqual(approvedNotStarted(rows).list.map(p => [p.row.tbID, p.label]), [['P2', 'Ready to start']])
assert.deepEqual(proposals(rows).list.map(p => [p.row.tbID, p.label]), [['P3', 'Awaiting review'], ['P4', 'Blocked']])
assert.deepEqual(poolByRole(pool()).map(r => [r.name, r.people, r.capacity, r.status]), [['Developer', 1, 2, 'Balanced'], ['Tester', 1, 1, 'Balanced'], ['Welder', 1, 0, 'No capacity set']])
assert.deepEqual(allocatedHours([...plantPlan(), ...plantAllocations()], 'project').map(a => [a.name, a.work]), [['Boiler', 90]])
const risks = riskProfile(rows)
assert.deepEqual(risks.summary, { name: 'All risks', high: 1, medium: 1, low: 1, notAssessed: 1, total: 4, exposure: 50 })
assert.deepEqual([risks.top[0].tbID, risks.key.length, risks.byProject[0].name], ['R1', 1, 'New store'])

// Risk under a task counts for its project; an average score of 9.7 (5 to 9 = moderate) takes 5 points off
const deep = [...rows, { tbID: 'R5', tbType: 'Task', tbSubType: 'Risk', tbName: 'Deep', tbSelfKey2: 'A1', tbMDScore: 9.7 }]
assert.equal(riskProfile(deep).byProject.find(p => p.name === 'New store').total, 3)
const riskCard = scoreCards(deep).find(c => c.key === 'risk')
assert.equal(riskCard.total[3], '9.7')

// --- the score cards through the tbrun code: its functions write HTML into a stand-in document ----------------
const file = `${process.env.TBRUNP_DIR || '../tbrunp'}/scripts/ppm/ppmScoreCard.js`
if (!existsSync(file)) console.log('report-portfolio: tbrun comparison skipped, no tbrunp checkout')
else {
  const source = readFileSync(file, 'utf8')
  const functions = source.slice(source.indexOf('function populateCScoreBalance'), source.indexOf('export function bscHelpHtml'))
  const severity = source.match(/const SEVERITY_BY_BAND = \{[^}]+\};/)[0]
  const tbrun = new Function('document', 'getRiskBand', 'projectFinder', `${severity}\n${functions}\nreturn { strategic: populatePScoreBalance, execute: populateCScoreBalance, strategy: populateInvestmentStrategy,
    objective: populateInvestmentObjectivesPercent, category: populateInvestmentCategory, risk: populateRiskBalance, resource: populateResourceBalance, duration: populateTimeHorizonBalance }`)
  const element = { innerHTML: '' }
  const populate = tbrun({ getElementById: () => element }, getRiskBand, projectFinder)
  const cellsOf = html => [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(tr => [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(td => td[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())).filter(r => r.length)
  const same = v => v.replace(/\.0(?=%|$)/, '').replace(/^0%$/, '0')   // "0%" and "0.0%" are the same
  for (const [name, plan] of [['costbars', rows], ['deep risk', deep], ['no scores', softwarePlan()], ['all', two[0].rows]]) {
    for (const card of scoreCards(plan)) {
      populate[card.key](plan, '')
      if (card.empty) { assert.ok(element.innerHTML.includes(card.empty)); continue }
      const theirs = cellsOf(element.innerHTML)
      card.rows.forEach((r, i) => assert.deepEqual(r.map(same), theirs[i].slice(0, r.length).map(same), `${name} ${card.key} row ${i}`))
      const text = theirs.flat().join(' | ')
      assert.ok(text.includes(card.kpi.label), `${name} ${card.key}: ${card.kpi.label} not in ${text}`)
      for (const t of (card.total || []).filter(Boolean)) assert.ok(text.includes(t), `${name} ${card.key}: ${t} not in ${text}`)
    }
  }
  console.log('report-portfolio: the eight score cards equal tbrun')
}
console.log('report-portfolio: all tests passed')
