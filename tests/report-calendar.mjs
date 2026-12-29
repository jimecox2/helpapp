// Report date and holidays per project - run with: npm run test:reports
import assert from 'node:assert/strict'
import { calendarFromAdminPanel, reportGroups, projectsOfGroups } from '../lib/reports/reportCalendar.js'
import { analyzeSchedule } from '../lib/reports/criticalPathEngine.js'
import { buildWeeklyStatus } from '../lib/reports/weeklyStatusEngine.js'

const panel = (date, ...holidays) => [
  { apID: '1', ap_name: 'Standard Config Settings', apStatusDate: date },
  ...holidays.map((h, i) => ({ apID: String(i + 2), ap_name: 'Standard Holidays', ap_HolidayDate: h })),
]
assert.deepEqual(calendarFromAdminPanel(panel('16-Dec-2026', '25-Dec-2026')), { reportDate: '16-Dec-2026', holidays: ['25-Dec-2026'] })
assert.deepEqual(calendarFromAdminPanel(null), { reportDate: null, holidays: [] })

// Two linked tasks over Christmas; B starts the work day after A
const plan = name => [
  { tbID: 'P1', tbType: 'Project', tbName: name, tbSelfKey2: '', tbStart: '21-Dec-2026', tbFinish: '31-Dec-2026' },
  { tbID: 'A', tbType: 'Task', tbName: 'Build', tbSelfKey2: 'P1', tbStart: '21-Dec-2026', tbFinish: '24-Dec-2026', tbWork: 32, tbOwner: 'Sam' },
  { tbID: 'B', tbType: 'Task', tbName: 'Test', tbSelfKey2: 'P1', tbPredecessor: 'A', tbStart: '28-Dec-2026', tbFinish: '30-Dec-2026', tbWork: 24, tbOwner: 'Sam' },
]
// Same prefixing as app/dashboard/pubsets/consolidated/page.jsx
const combine = (...pubsets) => pubsets.flatMap(([id, rows]) => rows.map(r => ({ ...r, tbID: `${id}-${r.tbID}`, tbSelfKey2: r.tbSelfKey2 ? `${id}-${r.tbSelfKey2}` : '' })))
const cpa = g => analyzeSchedule(g.rows, { statusDate: g.reportDate, holidays: g.holidays })

const connected = reportGroups({ isConnectedPubset: true, id: 5, pubsetName: 'Solo', tbmdjoined: plan('Solo'), report_date: '29-Dec-2026', holidays: ['25-Dec-2026'] })
assert.equal(connected.length, 1)
assert.equal(connected[0].assumed, false)

// 2 and 25 share a first digit: "25-A" is not in pubset 2
const source = {
  name: 'Both', published_date: '2026-12-23T15:00:00.000Z',
  tbmdjoined: combine([2, plan('Zinc')], [25, plan('Amber')]),
  tbdocuments: [
    { id: 2, name: 'Pubset two', report_date: '22-Dec-2026', holidays: [] },
    { id: 25, name: 'Pubset twenty-five', report_date: '29-Dec-2026', holidays: ['25-Dec-2026'] },
  ],
}
const groups = reportGroups(source)
assert.deepEqual(groups.map(g => [g.id, g.rows.length, g.reportDate, g.assumed]), [['2', 3, '22-Dec-2026', false], ['25', 3, '29-Dec-2026', false]])
assert.deepEqual(projectsOfGroups(groups).map(p => [p.tbName, p.group.name]), [['Amber', 'Pubset twenty-five'], ['Zinc', 'Pubset two']])

// The predecessor links survive combining, and the numbers equal the same pubset on its own
const alone = cpa(connected[0]).projects[0]
const inSource = cpa(groups[1]).projects[0]
assert.deepEqual(inSource.longestPath, ['25-A', '25-B'])
assert.deepEqual([inSource.longestPathWorkDays, inSource.projectFloat, inSource.staleCount], [alone.longestPathWorkDays, alone.projectFloat, alone.staleCount])
assert.equal(inSource.longestPathWorkDays, 7)               // Christmas Day left out
assert.equal(cpa(groups[0]).projects[0].longestPathWorkDays, 8)   // pubset 2 has no holidays

// Several predecessors: each one gets the pubset's id
const many = plan('Two').concat({ tbID: 'C', tbType: 'Milestone', tbName: 'Project Finish', tbSelfKey2: 'P1', tbPredecessor: 'A, B', tbStart: '31-Dec-2026', tbFinish: '31-Dec-2026' })
const two = reportGroups({ name: 'x', published_date: '2026-12-23T15:00:00.000Z', tbmdjoined: combine([2, many]), tbdocuments: [{ id: 2, name: 'Two', report_date: '22-Dec-2026', holidays: [] }] })[0]
assert.equal(two.rows.find(r => r.tbID === '2-C').tbPredecessor, '2-A, 2-B')
assert.deepEqual(cpa(two).projects[0].longestPath, ['2-A', '2-B', '2-C'])

// Each project is measured against its own date
const overdue = (g, id) => buildWeeklyStatus(g.rows, { projectID: id, statusDate: g.reportDate }).overdue.map(r => r.tbID)
assert.deepEqual(overdue(groups[0], '2-P1'), ['2-A'])
assert.deepEqual(overdue(groups[1], '25-P1'), ['25-A', '25-B'])

// A source saved before report dates were kept: its saved day, marked as assumed
const old = reportGroups({ ...source, tbdocuments: source.tbdocuments.map(({ id, name }) => ({ id, name })) })
assert.deepEqual(old.map(g => [g.reportDate, g.assumed]), [[source.published_date, true], [source.published_date, true]])
// ... and one with no catalogue at all still reports
assert.equal(reportGroups({ ...source, tbdocuments: null })[0].rows.length, 6)
assert.deepEqual(reportGroups(null), [])
console.log('report-calendar: all tests passed')
