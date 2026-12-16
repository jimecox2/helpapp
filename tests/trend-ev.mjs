// Earned Value of a Project across trend snapshots (lib/trend/earnedValue.js). Worked examples checked by hand.
// Run: npm run test:trend
import assert from 'node:assert/strict'
import {
  workDayList, workDayNumber, rateIndex, productsFromCodes, evProduct, UNITS_OF, projectLeaves, planOf, daysElapsed,
  earnedSchedule, pvCurve, earnedValueReport, summaryLine, EV_COLUMNS,
} from '@/lib/trend/earnedValue'

// Work days
assert.equal(workDayList('2026-01-05', '2026-01-16').length, 10)
assert.deepEqual(workDayList('2026-01-10', '2026-01-12'), ['2026-01-12'])        // Sat..Mon -> Mon
assert.equal(workDayNumber('2026-01-05', 1), '2026-01-05')
assert.equal(workDayNumber('2026-01-05', 6), '2026-01-12')
assert.equal(workDayNumber('2026-01-05', 40), '2026-02-27')
assert.equal(workDayNumber('2026-01-03', 1), '2026-01-05')                        // a Saturday start -> Monday

// Colours: the usual EV band, Green / Yellow / Red like the other reports
assert.equal(rateIndex(1.02), 'Green'); assert.equal(rateIndex(0.95), 'Green')
assert.equal(rateIndex(0.92), 'Yellow'); assert.equal(rateIndex(0.9), 'Yellow')
assert.equal(rateIndex(0.89), 'Red'); assert.equal(rateIndex(null), null)

// Product from the licence
assert.deepEqual(productsFromCodes(['TBT03', 'cbt02Demo', 'XX1', null]).sort(), ['Costbars', 'Timebars'])
assert.equal(evProduct(['Timebars', 'Costbars'], 'Timebars'), 'Timebars')       // the pubset's own, when licensed
assert.equal(evProduct(['Timebars', 'Costbars'], 'Agilebars'), 'Costbars')      // else Costbars, Timebars, Agilebars
assert.equal(evProduct(['Agilebars'], 'Costbars'), 'Agilebars')
assert.equal(evProduct([], 'Costbars'), 'Costbars')                             // no licence: the pubset's
assert.equal(evProduct([], ''), 'Timebars')
assert.deepEqual(UNITS_OF.Agilebars, ['hours'])
assert.deepEqual(UNITS_OF.Timebars, ['hours', 'cost'])
assert.deepEqual(UNITS_OF.Costbars, ['cost', 'hours'])

// A Project with two Tasks, 10 work days and 100 hours each, one after the other. BAC 200 h, PD 20 days.
const bar = (o) => ({ tb_type: 'Task', level_no: 4, percent_complete: 0, actual_hours: 0, actual_cost: 0, ...o })
const project = (o = {}) => bar({ tb_id: 'P', bar_name: 'Project P', tb_type: 'Project', level_no: 2, hierarchy_id: '01.01.00.00.00',
  baseline_start: '2026-01-05', baseline_finish: '2026-01-30', baseline_hours: 200, baseline_cost: 20000, forecast_finish: '2026-02-20', ...o })
const t1 = (o = {}) => bar({ tb_id: 'T1', bar_name: 'Design', hierarchy_id: '01.01.01.00.00', parent_bar: 'P',
  baseline_start: '2026-01-05', baseline_finish: '2026-01-16', baseline_hours: 100, baseline_cost: 10000, ...o })
const t2 = (o = {}) => bar({ tb_id: 'T2', bar_name: 'Build', hierarchy_id: '01.01.02.00.00', parent_bar: 'P',
  baseline_start: '2026-01-19', baseline_finish: '2026-01-30', baseline_hours: 100, baseline_cost: 10000, ...o })
const other = bar({ tb_id: 'Q', tb_type: 'Project', level_no: 2, hierarchy_id: '01.02.00.00.00', baseline_start: '2026-01-05',
  baseline_finish: '2026-03-30', baseline_hours: 999 })
const alloc = bar({ tb_id: 'A1', tb_type: 'Allocation', level_no: 5, hierarchy_id: '01.01.01.01.00', parent_bar: 'T1',
  baseline_start: '2026-01-05', baseline_finish: '2026-01-16', baseline_hours: 100 })
const snap = (reportDate, bars, label = '') => ({ documentId: `d${reportDate}`, report_date: reportDate, label, bars })

// Leaves: the Tasks, never the Allocation, never another Project's bars
let L = projectLeaves([project(), t1(), t2(), alloc, other], 'P')
assert.deepEqual(L.leaves.map(b => b.tb_id), ['T1', 'T2'])
// a Project with nothing under it is its own leaf
assert.deepEqual(projectLeaves([project()], 'P').leaves.map(b => b.tb_id), ['P'])

// The plan: 20 work days, 10 h a day
const plan = planOf([{ start: '2026-01-05', finish: '2026-01-16', value: 100 }, { start: '2026-01-19', finish: '2026-01-30', value: 100 }])
assert.equal(plan.days.length, 20); assert.equal(plan.bac, 200)
assert.equal(daysElapsed(plan, '2026-01-16'), 10); assert.equal(plan.cum[10], 100)
assert.equal(daysElapsed(plan, '2026-01-04'), 0); assert.equal(daysElapsed(plan, '2026-03-01'), 20)
assert.equal(earnedSchedule(plan, 50), 5)
assert.equal(earnedSchedule(plan, 125), 12.5)
assert.equal(earnedSchedule(plan, 0), 0)
assert.equal(earnedSchedule(plan, 500), 20)
const curve = pvCurve(plan)
assert.deepEqual(curve.map(p => p.date), ['2026-01-05', '2026-01-09', '2026-01-16', '2026-01-23', '2026-01-30'])
assert.deepEqual(curve.map(p => p.pv), [10, 50, 100, 150, 200])

// Report date 16-Jan (AT 10, PV 100): Design half done with 60 h spent, Build not started. EV 50.
// ES 5 -> SV(t) -5, SPI(t) 0.5, IEAC(t) 40 days -> 27-Feb-2026. CPI 50/60, EAC 240, VAC -40, TCPI 150/140.
const s1 = snap('2026-01-16', [project(), t1({ percent_complete: 50, actual_hours: 60, actual_cost: 6000 }), t2(), alloc, other], 'Week 2')
// 23-Jan (AT 15): Design done (110 h), Build 20 % (25 h). EV 120 -> ES 12, SV(t) -3, SPI(t) 0.8.
const s2 = snap('2026-01-23', [project(), t1({ percent_complete: 100, actual_hours: 110, actual_cost: 11000 }), t2({ percent_complete: 20, actual_hours: 25, actual_cost: 2500 })])
let rep = earnedValueReport([s2, s1], 'P', 'hours')                          // any order in, oldest first out
assert.equal(rep.noBaseline, false)
assert.deepEqual(rep.rows.map(r => r.reportDate), ['2026-01-16', '2026-01-23'])
let a = rep.rows[0]
assert.equal(a.bac, 200); assert.equal(a.pv, 100); assert.equal(a.ev, 50); assert.equal(a.ac, 60)
assert.equal(a.sv, -50); assert.equal(a.spi, 0.5); assert.equal(a.cv, -10); assert.equal(a.cpi, 0.83)
assert.equal(a.at, 10); assert.equal(a.es, 5); assert.equal(a.esDate, '2026-01-09')
assert.equal(a.svt, -5); assert.equal(a.spit, 0.5); assert.equal(a.ieact, 40); assert.equal(a.projectedFinish, '2026-02-27')
assert.equal(a.eac, 240); assert.equal(a.etc, 180); assert.equal(a.vac, -40); assert.equal(a.tcpi, 1.07)
assert.equal(a.pctPlanned, 50); assert.equal(a.pctEarned, 25)
assert.equal(a.forecastFinish, '2026-02-20'); assert.equal(a.baselineFinish, '2026-01-30'); assert.equal(a.label, 'Week 2')
assert.equal(a.projectBaseline, 200)
assert.equal(a.rebaselined, false)
let b = rep.rows[1]
assert.equal(b.ev, 120); assert.equal(b.at, 15); assert.equal(b.es, 12); assert.equal(b.svt, -3); assert.equal(b.spit, 0.8)
assert.equal(b.projectedFinish, workDayNumber('2026-01-05', 25))              // 20 / 0.8 = 25 days -> 06-Feb
assert.equal(b.projectedFinish, '2026-02-06')
assert.equal(rep.latest.reportDate, '2026-01-23')
assert.deepEqual(rep.curve.map(p => p.pv), [10, 50, 100, 150, 200])
assert.equal(summaryLine(a, 'hours'),
  '5 work days behind (SPI(t) 0.50). Projected finish 27-Feb-2026 against baseline 30-Jan-2026. Forecast hours 20% over budget. SPI, SPI(t), CPI below 0.90.')

// Cost: same plan, money
rep = earnedValueReport([s1], 'P', 'cost')
assert.equal(rep.rows[0].bac, 20000); assert.equal(rep.rows[0].ev, 5000); assert.equal(rep.rows[0].ac, 6000)
assert.match(rep.summary, /Forecast cost 20% over budget/)

// Ahead of plan, under budget, all Green
const s3 = snap('2026-01-16', [project(), t1({ percent_complete: 100, actual_hours: 90 }), t2({ percent_complete: 10, actual_hours: 8 })])
const c = earnedValueReport([s3], 'P', 'hours').rows[0]
assert.equal(c.ev, 110); assert.equal(c.es, 11); assert.equal(c.svt, 1); assert.equal(c.spit, 1.1)
assert.equal(rateIndex(c.spi), 'Green'); assert.equal(rateIndex(c.cpi), 'Green')
assert.equal(summaryLine(c, 'hours').startsWith('1 work day ahead (SPI(t) 1.10).'), true)

// Before the baseline start: AT 0, no SPI(t), no projected finish
const early = earnedValueReport([snap('2026-01-02', [project(), t1(), t2()])], 'P', 'hours').rows[0]
assert.equal(early.at, 0); assert.equal(early.spit, null); assert.equal(early.projectedFinish, null); assert.equal(early.pv, 0)
assert.match(summaryLine(early, 'hours'), /^Not started by its baseline yet\./)

// Complete: projected finish is the actual finish
const done = earnedValueReport([snap('2026-02-10', [project({ actual_finish: '2026-02-05' }), t1({ percent_complete: 100 }), t2({ percent_complete: 100 })])], 'P', 'hours').rows[0]
assert.equal(done.ev, 200); assert.equal(done.es, 20); assert.equal(done.projectedFinish, '2026-02-05')

// No baseline: noBaseline, nothing measured; bars without a baseline are listed
const nb = (o) => ({ baseline_start: null, baseline_finish: null, baseline_hours: null, baseline_cost: null, ...o })
rep = earnedValueReport([snap('2026-01-16', [project(nb({})), t1(nb({})), t2(nb({}))])], 'P', 'hours')
assert.equal(rep.noBaseline, true); assert.equal(rep.latest, null); assert.equal(rep.curve.length, 0)
assert.deepEqual(rep.unbaselined.map(x => x.tbId), ['T1', 'T2'])

// A bar added after the baseline is left out of BAC, PV and EV and listed
rep = earnedValueReport([snap('2026-01-16', [project(), t1({ percent_complete: 50 }), t2(),
  bar({ tb_id: 'T3', bar_name: 'Extra', hierarchy_id: '01.01.03.00.00', percent_complete: 100 })])], 'P', 'hours')
assert.equal(rep.rows[0].bac, 200); assert.equal(rep.rows[0].ev, 50)
assert.deepEqual(rep.unbaselined.map(x => x.name), ['Extra'])

// Re-baselined between snapshots: Build moved two weeks later
rep = earnedValueReport([s1, snap('2026-01-23', [project(), t1({ percent_complete: 100 }),
  t2({ baseline_start: '2026-02-02', baseline_finish: '2026-02-13' })])], 'P', 'hours')
assert.equal(rep.rows[0].rebaselined, false); assert.equal(rep.rows[1].rebaselined, true)
assert.equal(rep.latest.baselineFinish, '2026-02-13')
assert.equal(rep.curve[rep.curve.length - 1].date, '2026-02-13')

// A project not in a snapshot: that snapshot is skipped
rep = earnedValueReport([s1, snap('2026-01-23', [other])], 'P', 'hours')
assert.equal(rep.rows.length, 1)

// Columns: every key is unique and has a hover text
assert.equal(new Set(EV_COLUMNS.map(c => c[0])).size, EV_COLUMNS.length)
assert.ok(EV_COLUMNS.every(c => c[3]))

console.log('trend-ev: all passed')
