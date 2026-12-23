// Supply and Demand rules, and their numbers next to the real tbrun code - run with: npm run test:reports
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { register } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { allocationsOf, buildPeriods, demandRows, overload, summaryRows, supplyDemandCsv } from '../lib/reports/supplyDemand.js'
import { round2 } from '../lib/reports/resourceRules.js'
import { reportGroups } from '../lib/reports/reportCalendar.js'
import { combine, plantAllocations, plantPlan, pool, softwareAllocations, softwarePlan } from './fixtures/reportPlans.mjs'

const REPORT_DATE = '16-Dec-2026'
const rows = [...softwarePlan(), ...softwareAllocations()]
const groups = reportGroups({ isConnectedPubset: true, id: 1, pubsetName: 'Solo', tbmdjoined: rows, report_date: REPORT_DATE, holidays: [] })
const allocations = allocationsOf(groups)
const run = (unit, timeframe, groupBy, resources = pool()) => {
  const options = { periods: buildPeriods(REPORT_DATE, timeframe), unit, timeframe, groupBy, resources }
  const demand = demandRows(allocations, options)
  return { options, demand, summary: summaryRows(demand, options) }
}

// Weekly: Joe has 120 h over 20 work days = 30 h in a full week = 0.75 FTE
const weekly = run('FTE', 'Weekly', 'ResourceName')
assert.equal(weekly.options.periods[0].label, '14 Dec 26')
assert.equal(weekly.demand.find(r => r.id === '700').values[0], 0.75)
// Joe is off 3 days in the week ending 15 Jan: 2 of 5 days, Ann and Bob are in
const january = weekly.options.periods.findIndex(p => p.label === '11 Jan 27')
assert.equal(weekly.summary.pool[january], 2.4)
assert.equal(weekly.summary.pool[january + 1], 3)
assert.equal(weekly.summary.target[january], 3)

// Joe: 100 h in 9 days of January is over 8 h a day, but not over the month
const hours = run('Hours', 'Weekly', 'ResourceName')
assert.equal(overload(hours.demand.find(r => r.id === '700'), january, hours.options), 'over')
assert.equal(overload(hours.demand.find(r => r.id === '701'), january, hours.options), '')
const roles = run('FTE', 'Monthly', 'Role', pool().filter(r => r.tbResID !== '811'))
assert.equal(overload(roles.demand.find(r => r.id === 'Tester'), 1, roles.options), 'missing')

// Combined: a project of each pubset, even with the same ids inside
const both = allocationsOf(reportGroups({ name: 'Both', published_date: '2026-12-20', tbmdjoined: combine([7, rows], [31, [...plantPlan(), ...plantAllocations()]]),
  tbdocuments: [{ id: 7, name: 'A', report_date: REPORT_DATE }, { id: 31, name: 'B', report_date: '30-Nov-2026' }] }))
assert.deepEqual([...new Set(both.map(a => `${a.project}|${a.projectID}|${a.reportDate}`))], ['Website|7-P1|16-Dec-2026', 'Boiler|31-P1|30-Nov-2026'])

// FTE of part of a month is part of a person: Ann has 80 h in January, of 21 days x 7.5 h
const monthly = run('FTE', 'Monthly', 'ResourceName')
assert.equal(monthly.demand.find(r => r.id === '701').values[1], round2(60 / (21 * 7.5)))
// Hire dates in every format the app holds; the supply starts there and is not moved
for (const start of ['4/Jan/27', '04-Jan-2027', '1/4/27', '2027-01-04']) {
  const { summary } = run('FTE', 'Monthly', 'Role', [{ ...pool()[2], tbResStart: start }])
  assert.deepEqual(summary.pool.slice(0, 4), [0, 0.95, 1, 1], start)
}

const csv = supplyDemandCsv(weekly.summary, [{ id: '1', name: '=1+1', values: [-2] }], weekly.options)
assert.ok(csv.includes('"1","\'=1+1","-2"'))
assert.deepEqual(allocationsOf([]), [])

// --- the same data through the tbrun code --------------------------------------------
const TBRUNP = process.env.TBRUNP_DIR || '../tbrunp'
if (!existsSync(TBRUNP)) console.log('report-supply-demand: tbrun comparison skipped, no tbrunp checkout')
else {
  const stub = new URL('./fixtures/tbrunDatabaseStub.mjs', import.meta.url).href
  register(`data:text/javascript,${encodeURIComponent(`export const resolve = (s, c, next) => /tbdatabaseasync/.test(s) ? { url: ${JSON.stringify(stub)}, shortCircuit: true }
    : next(s === 'moment' && !/momentStub/.test(c.parentURL) ? ${JSON.stringify(new URL('./fixtures/momentStub.mjs', import.meta.url).href)} : s, c)`)}`)
  globalThis.document = {}
  globalThis.$ = () => ({ on() {} })
  globalThis.tbrunStores = {}
  const log = console.log
  console.log = () => {}
  const load = file => import(pathToFileURL(resolve(TBRUNP, 'scripts', file)).href)
  const { createUnifiedMonthlyUsageData, createUnifiedWeeklyUsageData } = await load('tbResourceUsageCalcs.js')
  const { calculateAndStoreResourceSupply } = await load('tbResourceSupply.js')

  // Work before the report month, no role, a person who is not in the pool, two projects with one name, hire dates
  const twin = [
    { tbID: 'P9', tbType: 'Project', tbName: 'Website', tbSelfKey2: 'PF' },
    { ...softwareAllocations()[0], tbID: 'L7', tbSelfKey2: 'P9', tbStart: '02-Nov-2026', tbFinish: '19-Feb-2027', tbWork: 301, tbMDPrimaryRole: '' },
    { ...softwareAllocations()[2], tbID: 'L8', tbSelfKey2: 'P9', tbResID: '999', tbOwner: 'Gone Away' },
  ]
  const PLANS = {
    plain: { rows, resources: pool() },
    hard: { rows: [...rows, ...twin], resources: [...pool(), { ...pool()[2], tbResID: '703', tbResStart: '9/1/25', tbResFinish: '30-Apr-2027' }, { ...pool()[2], tbResID: '704', tbResStart: '15/Feb/27' }] },
  }
  const field = { Monthly: 'tbResCalcMonth', Weekly: 'tbResCalcWeek' }
  let compared = 0
  for (const [name, plan] of Object.entries(PLANS)) {
    const mineOf = allocationsOf(reportGroups({ isConnectedPubset: true, id: 1, tbmdjoined: plan.rows, report_date: REPORT_DATE, holidays: [] }))
    for (const reportDate of [REPORT_DATE, '01-Jan-2027', '31-Jan-2027']) {
      Object.assign(globalThis.tbrunStores, { tbTimebars: plan.rows, tbResources: plan.resources, tbAdminPanel: [{ ap_name: 'Standard Config Settings', apStatusDate: reportDate }] })
      for (const timeframe of ['Monthly', 'Weekly']) for (const unit of ['Hours', 'FTE']) for (const groupBy of ['Project', 'ResourceName', 'Role']) {
        await (timeframe === 'Monthly' ? createUnifiedMonthlyUsageData : createUnifiedWeeklyUsageData)(groupBy, unit)
        const options = { periods: buildPeriods(reportDate, timeframe), unit, timeframe, groupBy, resources: plan.resources }
        const mine = demandRows(mineOf, options)
        const theirs = globalThis.tbrunStores.tbResCalcsUsage.map(t => ({
          id: { Project: t.groupByOrTbid, ResourceName: t.tbResCalcResID, Role: t.tbMDPrimaryRole }[groupBy],
          values: options.periods.map((_, i) => t[`${field[timeframe]}${i + 1}`]),
        }))
        const byId = list => [...list].map(({ id, values }) => ({ id, values })).sort((a, b) => a.id.localeCompare(b.id))
        assert.deepEqual(byId(mine), byId(theirs), `${name} ${reportDate} ${timeframe} ${unit} ${groupBy}`)
        compared += mine.length
      }
      // Generate Supply stores the Supply Pool per month, both units
      await calculateAndStoreResourceSupply(reportDate, null)
      for (const [unit, part] of [['Hours', 0], ['FTE', 1]]) {
        const pooled = summaryRows([], { periods: buildPeriods(reportDate, 'Monthly'), unit, resources: plan.resources }).pool
        const theirs = pooled.map((_, i) => round2(plan.resources.filter(r => r.tbResLabourType === 'Human').reduce((t, r) => t + Number(r[`tbResMonth${i + 1}`].split('/')[part]), 0)))
        assert.deepEqual(pooled, theirs, `${name} ${reportDate} pool ${unit}`)
      }
    }
  }
  console.log = log
  console.log(`report-supply-demand: ${compared} demand rows and the supply equal tbrun, weekly and monthly, hours and FTE`)
}
console.log('report-supply-demand: all tests passed')
