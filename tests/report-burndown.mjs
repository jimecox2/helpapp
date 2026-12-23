// Burndown rules - run with: npm run test:reports
import assert from 'node:assert/strict'
import { burndownBars, publishedCharts, reportDateLabel, seriesOfBars, seriesOfChart } from '../lib/reports/burndown.js'
import { reportGroups } from '../lib/reports/reportCalendar.js'
import { combine, plantPlan, softwarePlan } from './fixtures/reportPlans.mjs'

const chart = (tbChartTbId, reportDate, more = {}) => ({ tbChartTbId, reportDate, tbChartLabels: ['2026-12-15', '2026-12-16'], tbChartDataset1: [null, null], tbChartDataset2: [8, 0], ...more })
const groups = reportGroups({ name: 'Both', published_date: '2026-12-20', tbmdjoined: combine([7, softwarePlan()], [31, plantPlan()]),
  tbdocuments: [{ id: 7, name: 'A', report_date: '16-Dec-2026', holidays: ['25-Dec-2026'] }, { id: 31, name: 'B', report_date: '30-Nov-2026' }] })
const bars = burndownBars(groups)
assert.deepEqual(bars.map(b => [b.tbID, b.tbName]), [['31-P1', 'Boiler'], ['31-S1', 'Boiler > Replace'], ['7-P1', 'Website']])
const [boiler, , website] = bars

// 160 h, all of it: tasks sit under a Sub-Project. The curve starts at the total and ends at zero.
const curve = seriesOfBars(boiler)
assert.equal(curve.points[0].forecast, 160)
assert.equal(curve.points.at(-1).forecast, 0)
assert.equal(curve.hasPlanned, false)
assert.equal(curve.points.length, 36)                       // 35 work days and the day after
assert.ok(!seriesOfBars(website).points.some(p => p.label === '2026-12-25'))   // the pubset's holiday

// A planned line from the tasks' baseline
const planned = seriesOfBars({ ...boiler, tasks: boiler.tasks.map(t => ({ ...t, blStart: t.tbStart, blFinish: t.tbFinish, blWork: 50 })) })
assert.equal(planned.points[0].planned, 100)

// Charts: "P1" exists in both pubsets
const tagged = [chart('P1', '2026-12-16', { tbChartPubsetId: 7 }), chart('P1', '2026-12-23', { tbChartPubsetId: 7 }), chart('P1', '2026-11-30', { tbChartPubsetId: 31 })]
assert.deepEqual(publishedCharts(tagged, website, groups).map(c => c.reportDate), ['2026-12-23', '2026-12-16'])
assert.deepEqual(publishedCharts(tagged, boiler, groups).map(c => c.reportDate), ['2026-11-30'])
assert.deepEqual(publishedCharts([chart('P1', '2026-12-16')], website, groups), [])     // older source: whose is it?
assert.equal(publishedCharts([chart('S1', '2026-12-16')], bars[1], groups).length, 1)    // only one pubset has S1
assert.deepEqual(publishedCharts([{ tbChartTbId: 'P1', tbChartLabels: '["Wk1"]' }], website, groups), [])  // demo row
assert.deepEqual(seriesOfChart(tagged[0]), { points: [{ label: '2026-12-15', planned: null, forecast: 8 }, { label: '2026-12-16', planned: null, forecast: 0 }], hasPlanned: false, outside: [] })

assert.equal(reportDateLabel('2026-12-19', [{ label: '2026-12-18' }, { label: '2026-12-21' }]), '2026-12-18')
assert.equal(reportDateLabel('2026-12-01', [{ label: '2026-12-18' }]), null)
console.log('report-burndown: all tests passed')
