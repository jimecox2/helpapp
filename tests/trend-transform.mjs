// Project trends: the capture transform on the demo stores (tests/fixtures/trend). No Strapi, no network.
// Run:  npm run test:trend
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildSnapshot, reportDateOf, healthScore, toNumber, isRiskIssueOrCr, plainText } from '@/lib/trend/transform'
import { toIsoDate, workDaysBetween, dimDateRow } from '@/lib/trend/dates'
import {
  TREND_MD_FIELDS, TREND_FIELD_VERSION, findFinishMilestone, isFinishMilestoneName, TREND_METADATA_FIELDS, TREND_PROJECT_NUMBER_MD, trendColumnName,
  normalizeProjectNumber, checkProjectNumbers, projectNumbersKey,
} from '@/lib/trend/fields'

const load = (n) => JSON.parse(readFileSync(new URL(`./fixtures/trend/${n}.json`, import.meta.url), 'utf8'))
const tb = load('tb')
// The demo Projects get Project Numbers (field version 4 keys Projects by them); one typed loosely on purpose.
const NUMBERS = { A012: ' pnx001 ', B013: 'PNX002', B007: 'PNX003' }
const tbmdjoined = load('tbmdjoined').map(r => (NUMBERS[r.tbID] ? { ...r, tbMDProjectNumber: NUMBERS[r.tbID] } : r))
const tbschema = load('tbschema')
const tbadminpanel = load('tbadminpanel')
const pubset = { id: 7, name: 'Demo portfolio', source_product: 'Costbars', owner: 'pm@example.com', Customer_id: 'TB-TEST000001' }

// --- dates -----------------------------------------------------------------------------------------
assert.equal(toIsoDate('21-Sep-2026'), '2026-09-21')
assert.equal(toIsoDate('1 September 2026'), '2026-09-01')
assert.equal(toIsoDate('Sep 1, 2026'), '2026-09-01')
assert.equal(toIsoDate('2026-09-01T10:00:00.000Z'), '2026-09-01')
assert.equal(toIsoDate('31-Feb-2026'), null)
assert.equal(toIsoDate(''), null)
assert.equal(toIsoDate(null), null)
assert.equal(toIsoDate('na'), null)
assert.equal(workDaysBetween('2026-12-11', '2026-12-14'), 1)   // Fri -> Mon
assert.equal(workDaysBetween('2026-12-14', '2026-12-11'), -1)
assert.equal(workDaysBetween('2026-12-14', '2026-12-14'), 0)
assert.equal(workDaysBetween('2026-12-14', '2026-12-21'), 5)
assert.equal(workDaysBetween(null, '2026-12-14'), null)
assert.deepEqual(dimDateRow('2026-12-15'), { date: '2026-12-15', week_ending: '2026-12-20', month: 12, month_name: 'December', quarter: 4, year: 2026 })
assert.equal(dimDateRow('2026-12-20').week_ending, '2026-12-20')

// --- small rules -----------------------------------------------------------------------------------
assert.equal(toNumber('10,996.90'), 10996.9)
assert.equal(toNumber('0.00'), 0)
assert.equal(toNumber('na'), null)
assert.equal(toNumber(null), null)
assert.equal(healthScore('Green'), 3)
assert.equal(healthScore('yellow'), 2)
assert.equal(healthScore('Red'), 1)
assert.equal(healthScore('Not Assessed'), null)
assert.equal(healthScore(''), null)
assert.ok(isRiskIssueOrCr({ tbType: 'Task', tbSubType: 'Risk' }))
assert.ok(isRiskIssueOrCr({ tbType: 'Issue' }))
assert.ok(!isRiskIssueOrCr({ tbType: 'Task', tbSubType: 'Task' }))
assert.equal(reportDateOf(tbadminpanel), '2026-09-21')
assert.equal(reportDateOf([]), null)
assert.equal(TREND_MD_FIELDS.length, 133)
assert.equal(TREND_FIELD_VERSION, 5)
assert.equal(normalizeProjectNumber(' pnx001 '), 'PNX001')
assert.equal(normalizeProjectNumber('pn  x 1'), 'PN X 1')
assert.equal(normalizeProjectNumber(null), '')
assert.deepEqual(checkProjectNumbers([
  { tbId: 'a', name: 'A', number: 'p1' }, { tbId: 'b', name: 'B', number: 'P1 ' }, { tbId: 'c', name: 'C', number: '' }, { tbId: 'd', name: 'D', number: 'p2' },
]), {
  ok: [{ tbId: 'd', name: 'D', number: 'P2' }],
  skipped: [{ tbId: 'a', name: 'A', number: 'P1', reason: 'duplicate' }, { tbId: 'b', name: 'B', number: 'P1', reason: 'duplicate' },
    { tbId: 'c', name: 'C', number: '', reason: 'missing' }],
})
assert.equal(projectNumbersKey(['P1', 'P2']), '|P1|P2|')
assert.equal(projectNumbersKey([]), '')
assert.equal(trendColumnName('tbMDSeniorLevelCommitment'), 'senior_level_commitment')
assert.equal(trendColumnName('tbPASComplexityScore'), 'pas_complexity_score')
assert.equal(trendColumnName('tbMDROMEstimate'), 'rom_estimate')
assert.equal(trendColumnName('tbMDExtSystemID1'), 'ext_system_id1')
assert.equal(trendColumnName('tbMDtbLastModified'), 'tb_last_modified')
assert.equal(trendColumnName('tbMDLastModified'), 'last_modified')
assert.equal(TREND_METADATA_FIELDS.length, 78)
assert.ok(!TREND_METADATA_FIELDS.some(([f]) => f.includes('PAS')), 'no tbPAS fields in the metadata')
for (const f of ['tbMDStatus', 'tbMDHealth', 'tbMDHealthOverall', 'tbMDPM', 'tbMDEscalationLevel', 'tbMDProjectNumber',
  'tbMDExSponsor', 'tbMDRiskVsSizeAndComplexity', 'tbMDSeniorLevelCommitment', 'tbMDProduct', 'tbMDScore', 'tbMDCostbarsScore']) {
  assert.ok(!TREND_METADATA_FIELDS.some(([m]) => m === f), `${f} is not in the metadata`)
}
assert.equal(TREND_PROJECT_NUMBER_MD.length, 18)
assert.ok(!TREND_PROJECT_NUMBER_MD.some(([f]) => f === 'tbMDScore'), 'risk score left out')
const cols = TREND_METADATA_FIELDS.map(([, c]) => c)
assert.equal(new Set(cols).size, cols.length)
assert.equal(plainText('<p>One &amp; two</p><p>three</p>'), 'One & two\nthree')
assert.equal(plainText({ ops: [] }), '')
assert.equal(plainText(' plain '), 'plain')

// --- the demo pubset -------------------------------------------------------------------------------
const reportDate = reportDateOf(tbadminpanel)
const args = { tb, tbmdjoined, tbschema, reportDate, pubset, capturedBy: 'pm@example.com', capturedAt: '2026-12-15T12:00:00.000Z' }
const snap = buildSnapshot(args)
const withL5 = buildSnapshot({ ...args, includeL5: true, label: 'November month end' })

const allocations = tb.filter(r => r.tbType === 'Allocation').length
const risky = tb.filter(isRiskIssueOrCr).length
assert.equal(tb.length, 31)
assert.equal(allocations, 4)
assert.equal(risky, 4)
assert.equal(snap.bars.length, 31 - 4 - 4, 'no allocations, no risks / issues / CRs')
assert.equal(withL5.bars.length, 31 - 4, 'allocations kept when asked')
assert.ok(!snap.bars.some(b => b.tb_type === 'Allocation'))
assert.equal(withL5.bars.filter(b => b.tb_type === 'Allocation').length, 4)

assert.deepEqual(snap.meta, {
  pubset_id: 7, pubset_name: 'Demo portfolio', source_product: 'Costbars', owner: 'pm@example.com',
  Customer_id: 'TB-TEST000001', report_date: '2026-09-21', label: '', captured_at: '2026-12-15T12:00:00.000Z',
  captured_by: 'pm@example.com', includes_allocations: false, bar_count: 23, field_version: TREND_FIELD_VERSION,
  project_numbers: '|PNX001|PNX002|PNX003|',
  project_list: [{ number: 'PNX001', name: 'Technology Upgrades' }, { number: 'PNX002', name: 'Replace Windows with Linux Mint' },
    { number: 'PNX003', name: 'Cloud Document Storage' }].sort((a, b) => snap.meta.project_list.findIndex(x => x.number === a.number) - snap.meta.project_list.findIndex(x => x.number === b.number)),
})
assert.deepEqual(snap.skipped, [])
assert.equal(withL5.meta.label, 'November month end')
assert.equal(withL5.meta.includes_allocations, true)

// identity and hierarchy, from tb
const task = snap.bars.find(b => b.tb_id === '3773')
assert.equal(task.bar_name, 'AWS Architecture Proposal')
assert.equal(task.tb_type, 'Task')
assert.equal(task.level_no, 4)
assert.equal(task.hierarchy_id, '01.01.01.01.00')
assert.equal(task.parent_bar, 'A029')
assert.equal(task.owner, 'John Test')
assert.equal(task.project_number, 'PNX001', "the bar carries its Project's number, trimmed and upper case")
assert.equal(task.project_name, 'Technology Upgrades')
assert.equal(task.portfolio_name, tb.find(r => r.tbID === 'A004').tbName)
for (const gone of ['wbs', 'level', 'project_id', 'portfolio_id', 'risk_score', 'health_overall']) assert.ok(!(gone in task), `${gone} is gone`)
assert.equal(task.report_date, '2026-09-21')
assert.equal(task.forecast_start, '2026-09-28')
assert.equal(task.forecast_finish, '2026-10-10')
assert.equal(task.actual_start, null)
assert.equal(task.duration_days, 10)
assert.equal(task.work_hours, 20)
assert.equal(task.cost, 1)
assert.equal(task.is_milestone, false)
const project = snap.bars.find(b => b.tb_id === 'A012')
assert.equal(project.project_name, 'Technology Upgrades', 'a Project is its own project')
assert.equal(project.level_no, 2)
const ms = snap.bars.find(b => b.tb_id === '3962')
assert.equal(ms.is_milestone, true)
assert.equal(ms.project_name, 'Technology Upgrades')
assert.equal(snap.bars.find(b => b.tb_id === '3954'), undefined, 'issue left out')
const issueTask = withL5.bars.find(b => b.tb_id === '11100')
assert.equal(issueTask.cost, 13865.6, '"13,865.60" is read as a number')

// typed values only: dates are YYYY-MM-DD or null, numbers are numbers, nothing nested
for (const b of withL5.bars) {
  for (const [k, v] of Object.entries(b)) {
    assert.ok(v === null || ['string', 'number', 'boolean'].includes(typeof v), `${k} is ${typeof v}`)
    if (/(_start|_finish|report_date)$/.test(k) && v !== null) assert.match(v, /^\d{4}-\d{2}-\d{2}$/, k)
  }
  for (const k of ['work_hours', 'actual_hours', 'remaining_hours', 'cost', 'actual_cost', 'remaining_cost', 'percent_complete']) {
    assert.equal(typeof b[k], 'number', `${b.tb_id} ${k}`)
  }
}

// bar metadata and health scores, from tbmdjoined
const j = new Map(tbmdjoined.map(r => [String(r.tbID), r]))
for (const b of snap.bars) {
  const r = j.get(b.tb_id) || {}
  assert.equal(b.status, plainText(r.tbMDStatus))
  assert.equal(b.project_manager, plainText(r.tbMDPM))
  assert.equal(b.health_schedule_status, plainText(r.tbMDHealth))
  assert.equal(b.health_overall_score, healthScore(r.tbMDHealthOverall))
}
assert.ok(snap.bars.some(b => b.health_overall_score !== null), 'demo data has scored health')

// metadata: wide, one row per bar, always every column
assert.equal(snap.metadata.length, snap.bars.length)
for (const m of snap.metadata) {
  assert.deepEqual(Object.keys(m), ['tb_id', ...cols])
  assert.ok(snap.bars.some(b => b.tb_id === m.tb_id))
  for (const c of cols) assert.equal(typeof m[c], 'string')
}
assert.ok(snap.metadata.some(m => cols.some(c => m[c] !== '')), 'demo data has some metadata')

// no baseline in the demo: baseline columns stay null, variances null
assert.equal(task.baseline_finish, null)
assert.equal(task.cost_variance, null)
assert.equal(task.finish_variance_days, null)

// with a baseline: variances against it
const jWithBl = tbmdjoined.map(r => String(r.tbID) === '3773'
  ? { ...r, tbBLID: 'BL01', blStart: '28-Sep-2026', blFinish: '05-Oct-2026', blWork: '16', blCost: '0.5' } : r)
const bl = buildSnapshot({ ...args, tbmdjoined: jWithBl }).bars.find(b => b.tb_id === '3773')
assert.equal(bl.baseline_start, '2026-09-28')
assert.equal(bl.baseline_finish, '2026-10-05')
assert.equal(bl.finish_variance_days, 4, 'baseline Mon 5 Oct, forecast Sat 10 Oct: 4 work days late')
assert.equal(bl.baseline_hours, 16)
assert.equal(bl.hours_variance, 4)
assert.equal(bl.cost_variance, 0.5)

// projects: one row per Project, its own rolled-up measures, counts from its bars
assert.deepEqual(snap.projects.map(p => p.tb_id).sort(), ['A012', 'B007', 'B013'])
const p1 = snap.projects.find(p => p.tb_id === 'A012')
assert.equal(p1.work_hours, project.work_hours)
assert.equal(p1.cost, project.cost)
assert.equal(p1.bar_count, snap.bars.filter(b => b.project_name === 'Technology Upgrades').length)
assert.equal(p1.milestone_count, 2)
const jp = j.get('A012')
assert.equal(p1.executive_sponsor, plainText(jp.tbMDExSponsor))
assert.equal(p1.senior_level_commitment, plainText(jp.tbMDSeniorLevelCommitment))
assert.equal(p1.risk_vs_size_and_complexity, plainText(jp.tbMDRiskVsSizeAndComplexity))
assert.equal(p1.product, plainText(jp.tbMDProduct))
for (const [, c] of TREND_PROJECT_NUMBER_MD) assert.ok(c in p1 && (p1[c] === null || typeof p1[c] === 'number'), c)
assert.ok(!('risk_score' in p1) && !('score' in p1))
assert.ok(!('executive_sponsor' in task), 'project-only columns are not on bars')

// the Project Finish milestone (field version 5): none in the demo (its milestones are "Upgrades Finished", "Project Complete")
assert.equal(p1.finish_milestone_id, ''); assert.equal(p1.finish_milestone_date, null); assert.equal(p1.bars_after_finish, 0)
{
  const tb2 = tb.map(r => (r.tbID === '3964' ? { ...r, tbName: 'Project Finish' } : r.tbID === '3955' ? { ...r, tbFinish: '30-Jun-2027' } : r))
  const md2 = tbmdjoined.map(r => (r.tbID === '3964' ? { ...r, blStart: '18-Jun-2027', blFinish: '18-Jun-2027' } : r))
  const f = buildSnapshot({ ...args, tb: tb2, tbmdjoined: md2 }).projects.find(p => p.tb_id === 'A012')
  assert.equal(f.finish_milestone_id, '3964')
  assert.equal(f.finish_milestone_name, 'Project Finish')
  assert.equal(f.finish_milestone_date, '2027-06-26', "a milestone's date is its start")
  assert.equal(f.finish_milestone_baseline, '2027-06-18')
  assert.equal(f.finish_milestone_variance_days, 5)
  assert.equal(f.bars_after_finish, 1, 'task 3955 now finishes after it')
}
{
  const bars = [
    { tbId: 'P', name: 'P', type: 'Project', order: '01.01.00.00.00', date: '2027-01-01', finish: '2027-06-30' },
    { tbId: 'M1', name: 'Contract finish', type: 'Milestone', order: '01.01.02.00.00', date: '2027-05-01', finish: '2027-09-01', baselined: true },
    { tbId: 'M2', name: 'project FINISH date', type: 'Milestone', order: '01.01.03.01.00', date: '2027-06-01', finish: '2027-06-01', baselined: false },
    { tbId: 'X', name: 'Project Finish', type: 'Milestone', order: '01.02.03.00.00', date: '2028-01-01', baselined: true },  // another project
    { tbId: 'T', name: 'Task', type: 'Task', order: '01.01.04.00.00', date: '2027-05-01', finish: '2027-06-15' },
  ]
  const r = findFinishMilestone({ tbId: 'P', order: '01.01.00.00.00' }, bars)
  assert.equal(r.milestone.tbId, 'M2', 'the latest one wins, inside a Sub-Project too')
  assert.equal(r.problem, 'not-baselined')
  assert.deepEqual(r.later.map(b => b.tbId), ['T'], "M1's odd finish date is not read: a milestone's date is its start")
  assert.equal(findFinishMilestone({ tbId: 'P2', order: '01.02.00.00.00' }, bars.slice(0, 3)).problem, 'missing')
  assert.ok(isFinishMilestoneName('Contract Finish') && !isFinishMilestoneName('Project Complete') && !isFinishMilestoneName('Finish line'))
  for (const n of ['Project Finish Milestone', 'Proj Finish MS Cont', 'proj. finish', 'Cont_Finish']) assert.ok(isFinishMilestoneName(n), n)
  assert.ok(!isFinishMilestoneName('Content finish') && !isFinishMilestoneName('Controls Finished'))
}
{
  // dragged under another Project without a recalculation: the parent link counts, not the old place (Jim, 26 Dec 2026)
  const tb2 = tb.map(r => (r.tbID === '3964' ? { ...r, tbName: 'Proj Finish MS Cont', tbSelfKey2: 'B013' } : r))
  const s = buildSnapshot({ ...args, tb: tb2 })
  const of = id => s.projects.find(p => p.tb_id === id)
  if (of('B013')) assert.equal(of('B013').finish_milestone_id, '3964')
  assert.equal(of('A012').finish_milestone_id, '')
  assert.equal(of('A012').milestone_count, 1)
}

// baseline history (field version 3): no tbbaseline -> empty header and list
assert.deepEqual(p1.baselines, [])
assert.equal(p1.baseline_taken_on, null); assert.equal(p1.baseline_note, '')
const blRows = [
  { tbID: 'BL02:A012', tbStart: '05-Jan-2026', tbFinish: '30-Jan-2026', tbWork: 200, tbCost: '20,000', blTakenOn: '02-Jan-2026', blTakenBy: 'pm@example.com', blNote: 'Original plan' },
  { tbID: 'BL01:A012', tbStart: '05-Jan-2026', tbFinish: '13-Feb-2026', tbWork: 320, tbCost: 32000, blTakenOn: '2026-01-21T15:02:00.000Z', blTakenBy: 'pm@example.com', blNote: '<p>CR-14 approved &amp; scope added</p>' },
  { tbID: 'BL01:3773', tbStart: '05-Jan-2026', tbFinish: '16-Jan-2026', tbWork: 100 },   // a task: not kept
  { tbID: 'BL00:A012', tbStart: 'x' },                                                       // the structure row: never
  { tbID: 'A012' },                                                                         // not a baseline id
]
const p3 = buildSnapshot({ ...args, tbbaseline: blRows }).projects.find(p => p.tb_id === 'A012')
assert.deepEqual(p3.baselines.map(x => x.slot), [1, 2])
assert.deepEqual(p3.baselines[0], { slot: 1, taken_on: '2026-01-21', taken_by: 'pm@example.com', note: 'CR-14 approved & scope added',
  start: '2026-01-05', finish: '2026-02-13', hours: 320, cost: 32000 })
assert.equal(p3.baselines[1].cost, 20000)
assert.equal(p3.baseline_taken_on, '2026-01-21'); assert.equal(p3.baseline_taken_by, 'pm@example.com')
assert.equal(p3.baseline_note, 'CR-14 approved & scope added')
assert.deepEqual(buildSnapshot({ ...args, tbbaseline: blRows }).projects.find(p => p.tb_id === 'B007').baselines, [])

// a duplicate tbmdjoined row (a second baseline slot) does not add a bar
assert.equal(buildSnapshot({ ...args, tbmdjoined: [...tbmdjoined, ...tbmdjoined] }).bars.length, snap.bars.length)

// Project Numbers: a Project with none, or with one used twice in the pubset, is left out with its bars
const noNumber = buildSnapshot({ ...args, tbmdjoined: tbmdjoined.map(r => (r.tbID === 'B013' ? { ...r, tbMDProjectNumber: '  ' } : r)) })
assert.deepEqual(noNumber.projects.map(p => p.tb_id).sort(), ['A012', 'B007'])
assert.deepEqual(noNumber.skipped, [{ tbId: 'B013', name: 'Replace Windows with Linux Mint', number: '', reason: 'missing' }])
assert.ok(!noNumber.bars.some(b => b.tb_id === 'B013' || b.project_name === 'Replace Windows with Linux Mint'), 'its bars are gone')
assert.equal(noNumber.metadata.length, noNumber.bars.length)
assert.equal(noNumber.meta.project_numbers, '|PNX001|PNX003|')
assert.equal(noNumber.meta.bar_count, noNumber.bars.length)
const twice = buildSnapshot({ ...args, tbmdjoined: tbmdjoined.map(r => (r.tbID === 'B007' ? { ...r, tbMDProjectNumber: 'pnx001' } : r)) })
assert.deepEqual(twice.projects.map(p => p.tb_id), ['B013'])
assert.deepEqual(twice.skipped.map(p => [p.tbId, p.reason]).sort(), [['A012', 'duplicate'], ['B007', 'duplicate']])

// empty stores give an empty snapshot, not an error
const empty = buildSnapshot({ ...args, tb: [], tbmdjoined: null })
assert.equal(empty.bars.length, 0)
assert.equal(empty.projects.length, 0)

// size per bar (the design estimated about 0.6 KB of bar JSON and 1.5 KB of metadata)
const kb = (x) => Buffer.byteLength(JSON.stringify(x)) / 1024
console.log(`trend snapshot of the demo: ${snap.bars.length} bars, ${(kb(snap.bars) / snap.bars.length).toFixed(2)} KB/bar, `
  + `${(kb(snap.metadata) / snap.bars.length).toFixed(2)} KB/bar, total ${kb(snap).toFixed(1)} KB`)
console.log('trend transform: all tests passed')
