// Tree, table, Dossier, Charter and Gantt rules of the view-only reports. Run: npm run test:reports
import assert from 'node:assert/strict'
import { reportGroups } from '../lib/reports/reportCalendar.js'
import { cellText, compareCells, isBadVariance, isOverdue, kindOf, reportTree, tableCsv, toNumber, toTime } from '../lib/reports/reportRows.js'
import { charterOf, coreReportOf, dossierOf } from '../lib/reports/rowReports.js'
import { barDates, dayIndex, ganttRange, ganttTicks } from '../lib/reports/ganttScale.js'
import { COLUMN_SETS } from '../lib/reports/columnConfig.js'
import { REPORTS, REPORT_MENUS } from '../lib/reports/reportList.js'
import { combine, costbarsPlan, plantPlan, softwareAllocations, softwarePlan } from './fixtures/reportPlans.mjs'

const source = {
  tbmdjoined: combine([7, [...softwarePlan(), ...softwareAllocations()]], [31, plantPlan()]),
  tbdocuments: [{ id: 7, name: 'Software plan', source_product: 'Timebars', report_date: '16-Dec-2026' }, { id: 31, name: 'Plant', source_product: 'Agilebars', report_date: '30-Nov-2026' }],
}
const tree = reportTree(reportGroups(source))
const at = id => tree.find(n => n.id === id)

// tree
assert.equal(tree.length, source.tbmdjoined.length)
assert.deepEqual(tree.slice(0, 4).map(n => n.id), ['7-PF', '7-P1', '7-A1', '7-A2'])
assert.equal(at('7-L1').depth, 3)
assert.equal(at('7-L1').wbs, '1.1.2.1')
assert.equal(at('7-L1').project.id, '7-P1')
assert.equal(at('31-A1').portfolio.id, '31-PF')
assert.equal(at('31-PF').wbs, '2')
// hierarchy numbers win over the order of the data; a circle and a lost parent keep every bar
const odd = [['B', '', '02'], ['A', '', '01'], ['X', 'Y'], ['Y', 'X'], ['Z', 'gone']].map(([tbID, tbSelfKey2, tbHierarchyOrder]) => ({ tbID, tbSelfKey2, tbHierarchyOrder, tbType: 'Task' }))
const oddTree = reportTree([{ id: '', rows: odd }])
assert.equal(oddTree.length, 5)
assert.ok(oddTree.findIndex(n => n.id === 'A') < oddTree.findIndex(n => n.id === 'B'))

// overdue against the project's own report date
assert.equal(isOverdue(at('7-A3')), true) // should have started 9 December
assert.equal(isOverdue(at('7-A1')), false) // done
assert.equal(isOverdue(at('7-A4')), false) // January
assert.equal(isOverdue(at('31-A2')), false) // starts on the report date itself

// numbers, dates, text
assert.equal(toNumber('10,518.80'), 10518.8)
assert.equal(toNumber('na'), null)
assert.equal(toTime('24-Jan-2027'), new Date(2027, 0, 24).getTime())
assert.equal(toTime('2027-01-24T00:00:00.000Z'), new Date(2027, 0, 24).getTime())
assert.equal(cellText('tbCost', '10,518.80'), '$10,519')
assert.equal(cellText('tbWork', 146.6), '146.6')
assert.equal(cellText('tbMDNotes', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Hi"}]}]}'), 'Hi')
assert.equal(cellText('tbMDShowIn', '["Key Risks","Facility Schedule"]'), 'Key Risks, Facility Schedule')
assert.equal(cellText('tbMDProjectNumber', '1000'), '1000')
assert.deepEqual(['tbStart', 'blMDHealthOverall', 'tbCostID', 'tbCost', 'blCostVariance', 'tbMDHealthCost', 'tbMDCostBenefitAnalysis', 'tbMDHealth'].map(kindOf), ['date', 'health', 'text', 'money', 'money', 'health', 'text', 'text'])
assert.ok(compareCells('tbFinish', '02-Feb-2027', '10-Jan-2027') > 0)
assert.ok(compareCells('tbCost', '9', '10,000') < 0)
assert.ok(compareCells('tbOwner', '', 'Sam', -1) > 0, 'empty last both ways')
assert.equal(isBadVariance('blFinishVariance', -3), true)
assert.equal(isBadVariance('blStartVariance', 3), false)
assert.equal(isBadVariance('blCostVariance', 100), true)
assert.equal(tableCsv([{ field: 'tbName', title: 'Name' }, { field: 'tbCost', title: 'Cost' }], [{ tbName: '=1+1, "x"', tbCost: '1,000.5' }]), 'Name,Cost\r\n"\'=1+1, ""x""",1000.5')

// Dossier: the sheet the app ships with, else the published one
const config = coreReportOf({})
const all = dossierOf(at('7-P1'), config, { onlyWithData: false })
assert.equal(all.level.code, 'L2')
assert.ok(all.sections.length > 5)
const filled = dossierOf(at('7-P1'), config, { onlyWithData: true })
assert.ok(filled.sections.flatMap(s => s.fields).every(f => f.filled))
assert.ok(filled.sections.flatMap(s => s.fields).some(f => f.field === 'tbMDExecutiveSummary'))
assert.ok(!all.sections.some(s => s.heading === 'Benefits & Financial Value'), 'hidden for Timebars, as on the Core Form')
const own = [{ tbCRID: '1', tbCRForm: 'v2', tbCRFieldName: 'tbName', tbCRProject: 'show', tbCRSection: 'coreFormSection1-EssentialFacts', tbCRSectionName: 'Facts', tbCRLabel: 'Title' }]
assert.deepEqual(dossierOf(at('7-P1'), coreReportOf({ tbcorereport: own }), {}).sections.map(s => [s.heading, s.fields.map(f => f.label)]), [['Facts', ['Title']]])

// Charter: numbered sections, resources tagged Project Charter only
const plan = costbarsPlan()
plan.push({ tbID: 'L1', tbType: 'Allocation', tbSelfKey2: 'A1', tbName: 'Mason', tbOwner: 'Ann', tbWork: '1,200.5', tbMDShowIn: '["Project Charter"]' }, { tbID: 'L2', tbType: 'Allocation', tbSelfKey2: 'A1', tbName: 'Painter', tbWork: 5 })
const [group] = reportGroups({ isConnectedPubset: true, id: 5, name: 'x', source_product: 'Costbars', report_date: '14-Dec-2026', tbmdjoined: plan })
const charter = charterOf(reportTree([group]).find(n => n.id === 'P1'), config, { onlyWithData: true })
assert.deepEqual(charter.resources.map(r => r.tbID), ['L1'])
assert.equal(charter.totalHours, 1200.5)
assert.equal(charter.sections[0].title, 'Charter Summary')
assert.ok(charter.sections.flatMap(s => s.fields).some(f => f.field === 'expectedDuration' && f.value === '4 months'))

// Gantt
assert.deepEqual(barDates({ tbType: 'Milestone', tbStart: '01-Jan-2027', tbFinish: '01-Mar-2027' }), { start: toTime('01-Jan-2027'), finish: toTime('01-Jan-2027') })
assert.equal(barDates({ tbType: 'Task' }), null)
const range = ganttRange(tree)
assert.equal(range.from, toTime('01-Nov-2026'))
assert.equal(range.to, toTime('01-Mar-2027')) // the last allocation ends in February
assert.equal(range.days, 30 + 31 + 31 + 28)
for (const scale of ['weeks', 'months', 'quarters']) {
  const { top } = ganttTicks(range, scale)
  assert.equal(top.reduce((sum, t) => sum + t.days, 0), range.days, `${scale}: the heading covers the whole range`)
}
assert.equal(ganttTicks(range, 'weeks').bottom[0].label, '2') // Monday 2 November 2026

// the report list
assert.equal(REPORT_MENUS[0].key, 'ppm')
assert.equal(new Set(REPORTS.map(r => r.name)).size, REPORTS.length)
assert.equal(new Set(REPORTS.map(r => r.href)).size, REPORTS.length)
assert.ok(Object.values(COLUMN_SETS).every(s => s.config.tbID || s.label), 'column sets load')
console.log('report-rows: all tests passed')
