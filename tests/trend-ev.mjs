// Earned Value of a Project across trend snapshots (lib/trend/earnedValue.js). Worked examples checked by hand.
// Run: npm run test:trend
import assert from 'node:assert/strict'
import { projectsOfList, pickProjectSnapshots, projectByNumber } from '@/lib/trend/projects'
const r = (n) => Math.round(n * 100) / 100
import {
  workDayList, workDayNumber, rateIndex, productsFromCodes, evProduct, UNITS_OF, projectLeaves, planOf, daysElapsed, pvAt, timeAt,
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
// The figures come from the Project row (the mix): BAC its baseline, EV = BAC x its %, AC its actuals.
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
const snap = (reportDate, bars, label = '', projectRow = {}) => ({ documentId: `d${reportDate}`, report_date: reportDate, label, bars,
  projects: [{ tb_id: 'P', ...projectRow }] })

// Leaves (the curve's shape): the Tasks, never the Allocation, never another Project's bars
let L = projectLeaves([project(), t1(), t2(), alloc, other], 'P')
assert.deepEqual(L.leaves.map(b => b.tb_id), ['T1', 'T2'])
assert.deepEqual(projectLeaves([project()], 'P').leaves, [])

// The plan: 20 work days, 10 h a day
const items = [{ start: '2026-01-05', finish: '2026-01-16', value: 100 }, { start: '2026-01-19', finish: '2026-01-30', value: 100 }]
const plan = planOf(items)
assert.equal(plan.days.length, 20); assert.equal(plan.bac, 200); assert.equal(plan.straight, false)
assert.equal(daysElapsed(plan, '2026-01-16'), 10); assert.equal(plan.cum[10], 100)
assert.equal(daysElapsed(plan, '2026-01-04'), 0); assert.equal(daysElapsed(plan, '2026-03-01'), 20)
assert.equal(earnedSchedule(plan, 50), 5)
assert.equal(earnedSchedule(plan, 125), 12.5)
assert.equal(earnedSchedule(plan, 0), 0)
assert.equal(earnedSchedule(plan, 500), 20)
const curve = pvCurve(plan)
assert.deepEqual(curve.map(p => p.date), ['2026-01-05', '2026-01-09', '2026-01-16', '2026-01-23', '2026-01-30'])
assert.deepEqual(curve.map(p => p.pv), [10, 50, 100, 150, 200])
// cut at a date: the last point is that date
assert.deepEqual(pvCurve(plan, '2026-01-21').slice(-2), [{ date: '2026-01-16', pv: 100 }, { date: '2026-01-21', pv: 130 }])
// scaled to the Project's BAC (300): same shape, 1.5 x
const scaled = planOf(items, { start: '2026-01-05', finish: '2026-01-30', total: 300 })
assert.equal(scaled.cum[10], 150); assert.equal(scaled.bac, 300)
// front-loaded shape: Design 150 h in week 1-2, Build 50 h -> PV at day 10 is 150 of 200
const front = planOf([{ ...items[0], value: 150 }, { ...items[1], value: 50 }], { start: '2026-01-05', finish: '2026-01-30', total: 200 })
assert.equal(front.cum[10], 150)
// no leaf baselines: a straight line over the Project's baseline days
const straight = planOf([], { start: '2026-01-05', finish: '2026-01-30', total: 200 })
assert.equal(straight.straight, true); assert.equal(straight.cum[10], 100); assert.equal(straight.cum[5], 50)
// a leaf outside the Project's dates counts on the first / last day
const outside = planOf([{ start: '2026-02-02', finish: '2026-02-06', value: 50 }, items[0]], { start: '2026-01-05', finish: '2026-01-30', total: 150 })
assert.equal(r(outside.cum[20] - outside.cum[19]), 50)

// Report date 16-Jan (AT 10, PV 100): the Project 25 % complete (EV 50) with 60 h actual.
// ES 5 -> SV(t) -5, SPI(t) 0.5, IEAC(t) 40 days -> 27-Feb-2026. CPI 50/60, EAC 240, VAC -40, TCPI 150/140.
const s1 = snap('2026-01-16', [project({ percent_complete: 25, actual_hours: 60, actual_cost: 6000 }), t1({ percent_complete: 50 }), t2(), alloc, other], 'Week 2')
// 23-Jan (AT 15): 60 % (EV 120), 135 h -> ES 12, SV(t) -3, SPI(t) 0.8.
const s2 = snap('2026-01-23', [project({ percent_complete: 60, actual_hours: 135, actual_cost: 13500 }), t1({ percent_complete: 100 }), t2({ percent_complete: 20 })])
let rep = earnedValueReport([s2, s1], 'P', 'hours')                          // any order in, oldest first out
assert.equal(rep.noBaseline, false)
assert.deepEqual(rep.rows.map(x => x.reportDate), ['2026-01-16', '2026-01-23'])
let a = rep.rows[0]
assert.equal(a.bac, 200); assert.equal(a.pv, 100); assert.equal(a.ev, 50); assert.equal(a.ac, 60)
assert.equal(a.sv, -50); assert.equal(a.spi, 0.5); assert.equal(a.cv, -10); assert.equal(a.cpi, 0.83)
assert.equal(a.at, 10); assert.equal(a.es, 5); assert.equal(a.esDate, '2026-01-09')
assert.equal(a.svt, -5); assert.equal(a.spit, 0.5); assert.equal(a.ieact, 40); assert.equal(a.projectedFinish, '2026-02-27')
assert.equal(a.eac, 240); assert.equal(a.etc, 180); assert.equal(a.vac, -40); assert.equal(a.tcpi, 1.07)
assert.equal(a.pctPlanned, 50); assert.equal(a.pctEarned, 25)
assert.equal(a.forecastFinish, '2026-02-20'); assert.equal(a.baselineFinish, '2026-01-30'); assert.equal(a.label, 'Week 2')
assert.equal(a.rebaselined, false); assert.equal(a.bacChange, null)
let b = rep.rows[1]
assert.equal(b.ev, 120); assert.equal(b.at, 15); assert.equal(b.es, 12); assert.equal(b.svt, -3); assert.equal(b.spit, 0.8)
assert.equal(b.projectedFinish, '2026-02-06')                                   // 20 / 0.8 = 25 days
assert.equal(b.bacChange, 0); assert.equal(b.finishChangeDays, 0)
assert.equal(rep.latest.reportDate, '2026-01-23')
assert.deepEqual(rep.curve.map(p => p.pv), [10, 50, 100, 150, 200])
assert.deepEqual(rep.changes, []); assert.deepEqual(rep.earlierCurves, [])
assert.deepEqual(rep.bacSteps, [{ date: '2026-01-16', bac: 200 }, { date: '2026-01-23', bac: 200 }])
assert.equal(summaryLine(a, 'hours'),
  '5 work days behind (SPI(t) 0.50). Projected finish 27-Feb-2026 against baseline 30-Jan-2026. Forecast hours 20% over budget. SPI, SPI(t), CPI below 0.90.')

// EV and AC follow the Project row, not the bars: the task % does not matter
const s1b = snap('2026-01-16', [project({ percent_complete: 25, actual_hours: 60 }), t1({ percent_complete: 100, actual_hours: 999 }), t2()])
assert.equal(earnedValueReport([s1b], 'P', 'hours').rows[0].ev, 50)
assert.equal(earnedValueReport([s1b], 'P', 'hours').rows[0].ac, 60)

// Cost: same plan, money
rep = earnedValueReport([s1], 'P', 'cost')
assert.equal(rep.rows[0].bac, 20000); assert.equal(rep.rows[0].ev, 5000); assert.equal(rep.rows[0].ac, 6000)
assert.match(rep.summary, /Forecast cost 20% over budget/)

// Ahead of plan, under budget, all Green
const s3 = snap('2026-01-16', [project({ percent_complete: 55, actual_hours: 98 }), t1(), t2()])
const c = earnedValueReport([s3], 'P', 'hours').rows[0]
assert.equal(c.ev, 110); assert.equal(c.es, 11); assert.equal(c.svt, 1); assert.equal(c.spit, 1.1)
assert.equal(rateIndex(c.spi), 'Green'); assert.equal(rateIndex(c.cpi), 'Green')
assert.equal(summaryLine(c, 'hours').startsWith('1 work day ahead (SPI(t) 1.10).'), true)

// Before the baseline start: AT 0, no SPI(t), no projected finish
const early = earnedValueReport([snap('2026-01-02', [project(), t1(), t2()])], 'P', 'hours').rows[0]
assert.equal(early.at, 0); assert.equal(early.spit, null); assert.equal(early.projectedFinish, null); assert.equal(early.pv, 0)
assert.match(summaryLine(early, 'hours'), /^Not started by its baseline yet\./)

// Complete: projected finish is the actual finish
const done = earnedValueReport([snap('2026-02-10', [project({ percent_complete: 100, actual_finish: '2026-02-05' }), t1(), t2()])], 'P', 'hours').rows[0]
assert.equal(done.ev, 200); assert.equal(done.es, 20); assert.equal(done.projectedFinish, '2026-02-05')

// No Project baseline: noBaseline; leaves without a baseline are listed
const nb = (o) => ({ baseline_start: null, baseline_finish: null, baseline_hours: null, baseline_cost: null, ...o })
rep = earnedValueReport([snap('2026-01-16', [project(nb({})), t1(nb({})), t2(nb({}))])], 'P', 'hours')
assert.equal(rep.noBaseline, true); assert.equal(rep.latest, null); assert.equal(rep.curve.length, 0)
assert.deepEqual(rep.unbaselined.map(x => x.tbId), ['T1', 'T2'])
// Project baselined but the bars below not: a straight line, still measured
rep = earnedValueReport([snap('2026-01-16', [project({ percent_complete: 25 }), t1(nb({})), t2(nb({}))])], 'P', 'hours')
assert.equal(rep.rows[0].straightLine, true); assert.equal(rep.rows[0].pv, 100); assert.equal(rep.rows[0].ev, 50)

// A bar added after the baseline: listed, and it does not change the Project's BAC
rep = earnedValueReport([snap('2026-01-16', [project({ percent_complete: 25 }), t1(), t2(),
  bar({ tb_id: 'T3', bar_name: 'Extra', hierarchy_id: '01.01.03.00.00', percent_complete: 100 })])], 'P', 'hours')
assert.equal(rep.rows[0].bac, 200); assert.equal(rep.rows[0].ev, 50)
assert.deepEqual(rep.unbaselined.map(x => x.name), ['Extra'])

// A formal baseline change between the 2nd and 3rd report dates: Build grows to 220 h and finishes 13-Feb.
// BL01 now 320 h to 13-Feb, set 28-Jan-2026 with a note; the old one is BL02 in the history.
const history = [
  { slot: 1, taken_on: '2026-01-28', taken_by: 'pm@example.com', note: 'CR-14 approved', start: '2026-01-05', finish: '2026-02-13', hours: 320, cost: 32000 },
  { slot: 2, taken_on: '2026-01-02', taken_by: 'pm@example.com', note: 'Original plan', start: '2026-01-05', finish: '2026-01-30', hours: 200, cost: 20000 },
]
const nbl = { baseline_finish: '2026-02-13', baseline_hours: 320, baseline_cost: 32000 }
const s4 = snap('2026-01-30', [project({ ...nbl, percent_complete: 50, actual_hours: 170 }), t1({ percent_complete: 100 }),
  t2({ baseline_finish: '2026-02-13', baseline_hours: 220, percent_complete: 30 })], '',
  { baseline_taken_on: '2026-01-28', baseline_taken_by: 'pm@example.com', baseline_note: 'CR-14 approved', baselines: history })
rep = earnedValueReport([s1, s2, s4], 'P', 'hours')
assert.deepEqual(rep.rows.map(x => x.rebaselined), [false, false, true])
assert.equal(rep.rows[2].bac, 320); assert.equal(rep.rows[2].bacChange, 120); assert.equal(rep.rows[2].finishChangeDays, 10)
assert.equal(rep.rows[2].baselineTakenOn, '2026-01-28')
assert.equal(rep.rows[2].ev, 160)                                                // 320 x 50 %
// measured against the new baseline: 30 work days, PV through 30-Jan = 100 (T1) + 220 x 10/20 = 210
assert.equal(rep.rows[2].plannedDays, 30); assert.equal(rep.rows[2].pv, 210)
// earlier rows keep their own baseline
assert.equal(rep.rows[1].bac, 200); assert.equal(rep.rows[1].pv, 150)
assert.equal(rep.changes.length, 1)
assert.deepEqual(rep.changes[0], { date: '2026-01-28', between: ['2026-01-23', '2026-01-30'], by: 'pm@example.com', note: 'CR-14 approved',
  bacBefore: 200, bacAfter: 320, bacChange: 120, finishBefore: '2026-01-30', finishAfter: '2026-02-13', finishChangeDays: 10 })
assert.equal(rep.earlierCurves.length, 1)
assert.equal(rep.earlierCurves[0].until, '2026-01-28')
assert.deepEqual(rep.earlierCurves[0].points.slice(-1), [{ date: '2026-01-28', pv: 180 }])
assert.equal(rep.curve[rep.curve.length - 1].date, '2026-02-13'); assert.equal(rep.curve[rep.curve.length - 1].pv, 320)
assert.deepEqual(rep.bacSteps.map(x => x.bac), [200, 200, 320])
assert.deepEqual(rep.history.map(h => [h.slot, h.bac]), [[1, 320], [2, 200]])
assert.match(rep.summary, /Re-baselined 1 time \(latest 28-Jan-2026\): BAC \+120 h, finish \+10 work days\.$/)

// Version 2 snapshots (no taken-on date): the change is dated "between" two report dates
const s4v2 = { ...s4, projects: [{ tb_id: 'P' }] }
rep = earnedValueReport([s1, s2, s4v2], 'P', 'hours')
assert.equal(rep.changes[0].date, null); assert.deepEqual(rep.changes[0].between, ['2026-01-23', '2026-01-30'])
assert.equal(rep.earlierCurves[0].until, '2026-01-30')
assert.match(rep.summary, /Re-baselined 1 time \(latest between 23-Jan-2026 and 30-Jan-2026\)/)

// A baseline set and replaced between two captures shows from the history (not captured)
const hist3 = [history[0], { slot: 2, taken_on: '2026-01-26', taken_by: 'pm@example.com', note: 'Interim', finish: '2026-02-06', hours: 260, cost: 26000 }, { ...history[1], slot: 3 }]
rep = earnedValueReport([s1, s2, { ...s4, projects: [{ tb_id: 'P', baseline_taken_on: '2026-01-28', baselines: hist3 }] }], 'P', 'hours')
assert.deepEqual(rep.changes.map(x => [x.date, !!x.notCaptured]), [['2026-01-26', true], ['2026-01-28', false]])
assert.equal(rep.changes[0].note, 'Interim')

// A project not in a snapshot: that snapshot is skipped
rep = earnedValueReport([s1, snap('2026-01-23', [other])], 'P', 'hours')
assert.equal(rep.rows.length, 1)

// Columns: every key is unique and has a hover text
assert.equal(new Set(EV_COLUMNS.map(c => c[0])).size, EV_COLUMNS.length)
assert.ok(EV_COLUMNS.every(c => c[3]))

// --- Project Number (field version 4): the Project is found by its number in every snapshot -------------------------
const renumbered = (x, id) => ({ ...x, bars: x.bars.map(b => (b.tb_id === 'P' ? { ...b, tb_id: id } : b)),
  projects: x.projects.map(p => ({ ...p, tb_id: id, project_number: 'PNX001' })) })
const byNumber = earnedValueReport([renumbered(s1, 'P'), renumbered(s2, 'P')], 'pnx001 ', 'hours')
assert.deepEqual(byNumber.rows.map(r => r.ev), earnedValueReport([s1, s2], 'P', 'hours').rows.map(r => r.ev), 'same figures by number')

const list = [
  { documentId: 'a', report_date: '2026-01-09', captured_at: '2026-01-09T10:00Z', label: '', field_version: 4, pubset_name: 'Old name', project_list: [{ number: 'PNX001', name: 'Office move' }] },
  { documentId: 'b', report_date: '2026-01-16', captured_at: '2026-01-16T10:00Z', label: '', field_version: 4, pubset_name: 'New name', project_list: [{ number: 'PNX001', name: 'Office Move' }, { number: 'PNX002', name: 'Payroll' }] },
  { documentId: 'c', report_date: '2026-01-16', captured_at: '2026-01-16T11:00Z', label: '', field_version: 4, pubset_name: 'Other pubset', project_list: [{ number: 'PNX001', name: 'Office Move' }] },
  { documentId: 'd', report_date: '2026-01-16', captured_at: '2026-01-16T09:00Z', label: 'Month end', field_version: 4, project_list: [{ number: 'PNX001', name: 'Office Move' }] },
  { documentId: 'e', report_date: '2026-01-23', captured_at: '2026-01-23T09:00Z', label: '', field_version: 3, project_list: [{ number: 'OLD', name: 'Old layout' }] },
]
assert.deepEqual(projectsOfList(list), [
  { number: 'PNX001', name: 'Office Move', snapshots: 4, lastReportDate: '2026-01-16', pubset: 'Other pubset' },
  { number: 'PNX002', name: 'Payroll', snapshots: 1, lastReportDate: '2026-01-16', pubset: 'New name' },
], 'one entry per number, named as in its newest snapshot; older layouts left out')
assert.deepEqual(pickProjectSnapshots(list).map(x => x.documentId), ['c', 'd', 'a'],
  'one per report date and label: the one captured last wins; the labelled one is kept')
assert.equal(projectByNumber({ projects: [{ tb_id: 'X', project_number: 'PNX001' }] }, 'pnx001').tb_id, 'X')

// The Project Finish milestone (field version 5) sets the finish: its baseline date ends the plan, its date is the forecast
{
  const ms = { finish_milestone_id: 'M', finish_milestone_name: 'Project Finish', finish_milestone_date: '2026-02-13', finish_milestone_baseline: '2026-02-06' }
  const withMs = earnedValueReport([snap('2026-01-16', [project({ percent_complete: 50 }), t1(), t2()], '', ms)], 'P', 'hours')
  assert.equal(withMs.finishSource, 'milestone'); assert.equal(withMs.finishWarning, '')
  assert.equal(withMs.latest.baselineFinish, '2026-02-06', "the milestone's baseline date, not the Project's 30-Jan")
  assert.equal(withMs.latest.forecastFinish, '2026-02-13', "the milestone's date, not the Project bar's 20-Feb")
  assert.equal(withMs.latest.plannedDays, 25, 'the plan runs to the milestone: 5 Jan to 6 Feb')
  assert.equal(withMs.curve[withMs.curve.length - 1].date, '2026-02-06'); assert.equal(withMs.curve[withMs.curve.length - 1].pv, 200)
  const none = earnedValueReport([snap('2026-01-16', [project({ percent_complete: 50 }), t1(), t2()])], 'P', 'hours')
  assert.equal(none.finishSource, 'project'); assert.match(none.finishWarning, /milestone is missing/)
  assert.equal(none.latest.baselineFinish, '2026-01-30'); assert.equal(none.latest.forecastFinish, '2026-02-20')
  const notBl = earnedValueReport([snap('2026-01-16', [project({ percent_complete: 50 }), t1(), t2()], '', { ...ms, finish_milestone_baseline: null })], 'P', 'hours')
  assert.equal(notBl.finishSource, 'project'); assert.match(notBl.finishWarning, /"Project Finish" is not in the baseline/)
  assert.ok(EV_COLUMNS.some(([k]) => k === 'finishSource'))
}

// The report date by the app's engine rules (Jim, 17 Dec 2026): Monday 11 Jan. A bar running 5-15 Jan (50 h, 5 h a day)
// has done the 11th (35 h); a bar starting on the 11th (8 h) has not started; a Saturday bar (9 Jan, 8 h) is done.
{
  const p = planOf([
    { start: '2026-01-05', finish: '2026-01-16', value: 50 },
    { start: '2026-01-11', finish: '2026-01-11', value: 8 },   // Sunday: planned Monday, but it started before the date
    { start: '2026-01-12', finish: '2026-01-12', value: 8 },   // starts on the report date (Monday 12th)
  ])
  assert.equal(pvAt(p, '2026-01-12'), 6 * 5 + 8, 'straddler counts the report date, the Sunday bar counts, the starter does not')
  assert.equal(p.cum[daysElapsed(p, '2026-01-12')], 6 * 5 + 8 + 8, 'the curve itself keeps the whole day')
  assert.equal(pvAt(p, '2026-01-13'), 7 * 5 + 16, 'a date with no starters is the whole day')
  const t = timeAt(p, '2026-01-12')
  assert.ok(t > 5 && t < 6, 'time at the report date is part of its day')
}
console.log('trend-ev: all passed')
