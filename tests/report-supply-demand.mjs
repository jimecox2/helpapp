// Supply and Demand rules, and their numbers next to the real tbrun code - run with: npm run test:reports
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { register } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { allocationsOf, buildPeriods, demandRows, overload, summaryRows, supplyDemandCsv } from '../lib/reports/supplyDemand.js'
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

// Weekly: Joe has 120 h over 20 work days = 30 h in a full week = 0.75 FTE (the app shows 3.75)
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
  globalThis.tbrunStores = {
    tbTimebars: rows, tbResources: pool(), tbResCalcsUsage: [], tbAdminPanel: [{ ap_name: 'Standard Config Settings', apStatusDate: REPORT_DATE }],
    tbTags: ['Developer', 'Tester'].map(tbTagName => ({ tbTagGroup: 'Primary Role', tbTagName })),
  }
  const log = console.log
  console.log = () => {}
  const load = file => import(pathToFileURL(resolve(TBRUNP, 'scripts', file)).href)
  const { createUnifiedMonthlyUsageData, createUnifiedWeeklyUsageData } = await load('tbResourceUsageCalcs.js')
  const { calculateAndStoreResourceSupply } = await load('tbResourceSupply.js')
  await calculateAndStoreResourceSupply(REPORT_DATE, null)
  const key = { Project: 'tbResCalcProject', ResourceName: 'tbResCalcResID', Role: 'tbMDPrimaryRole' }
  // FTE of a project or role: the app takes the first allocation's calendar for all, so compare on one calendar
  const oneCalendar = pool().map(r => ({ ...r, tbResResourceCalendar: '8' }))
  const compare = async (unit, timeframe, groupBy, tbrun, field, count) => {
    const resources = unit === 'FTE' && groupBy !== 'ResourceName' ? oneCalendar : pool()
    globalThis.tbrunStores.tbResources = resources
    await tbrun(groupBy, unit, { apStatusDate: REPORT_DATE })
    const mine = run(unit, timeframe, groupBy, resources).demand
    const theirs = globalThis.tbrunStores.tbResCalcsUsage
    assert.equal(mine.length, theirs.length)
    for (const t of theirs) {
      const m = mine.find(r => (groupBy === 'Project' ? r.name : r.id) === t[key[groupBy]])
      assert.deepEqual(m.values.slice(0, count), Array.from({ length: count }, (_, i) => t[`${field}${i + 1}`]), `${unit} ${timeframe} ${groupBy} ${t[key[groupBy]]}`)
    }
  }
  const people = globalThis.tbrunStores.tbResources.filter(r => r.tbResLabourType === 'Human')
  for (const groupBy of Object.keys(key)) {
    for (const unit of ['Hours', 'FTE']) await compare(unit, 'Monthly', groupBy, createUnifiedMonthlyUsageData, 'tbResCalcMonth', 24)
    await compare('Hours', 'Weekly', groupBy, createUnifiedWeeklyUsageData, 'tbResCalcWeek', 32)
  }
  // Supply Pool per month, both units
  for (const [unit, part] of [['Hours', 0], ['FTE', 1]]) {
    const theirs = Array.from({ length: 24 }, (_, i) => people.reduce((t, r) => t + Number(r[`tbResMonth${i + 1}`].split('/')[part]), 0))
    run(unit, 'Monthly', 'Role').summary.pool.forEach((v, i) => assert.ok(Math.abs(v - theirs[i]) < 0.005, `pool ${unit} month ${i + 1}: ${v} / ${theirs[i]}`))
  }
  await createUnifiedWeeklyUsageData('ResourceName', 'FTE', {})
  console.log = log
  console.log(`report-supply-demand: monthly demand and supply, and weekly hours, equal tbrun (its weekly FTE for the 0.75 above: ${globalThis.tbrunStores.tbResCalcsUsage.at(-2)?.tbResCalcWeek1})`)
}
console.log('report-supply-demand: all tests passed')
