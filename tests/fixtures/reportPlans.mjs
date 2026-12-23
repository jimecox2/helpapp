// Two small made-up plans in the shape the app publishes (tbmdjoined, tbadminpanel), for the report tests.

export const panel = (date, ...holidays) => [
  { apID: '1', ap_name: 'Standard Config Settings', apStatusDate: date },
  ...holidays.map((h, i) => ({ apID: String(i + 2), ap_name: 'Standard Holidays', ap_HolidayDate: h })),
]

/** Prefixes ids the way app/dashboard/pubsets/consolidated/page.jsx combines pubsets. */
export const combine = (...pubsets) => pubsets.flatMap(([id, rows]) =>
  rows.map(r => ({ ...r, tbID: `${id}-${r.tbID}`, tbSelfKey2: r.tbSelfKey2 ? `${id}-${r.tbSelfKey2}` : r.tbSelfKey2 })))

const row = (tbID, tbType, tbName, tbSelfKey2, tbStart, tbFinish, more = {}) =>
  ({ tbID, tbType, tbName, tbSelfKey2, tbStart, tbFinish, tbPredecessor: null, tbPercentComplete: 0, tbWork: 0, tbAWork: 0, tbWorkRemaining: 0, tbCost: 0, tbACost: 0, tbOwner: 'Sam Lee', ...more })
const task = (id, name, parent, start, finish, work, pct, more = {}) =>
  row(id, 'Task', name, parent, start, finish, { tbWork: work, tbAWork: work * pct / 100, tbWorkRemaining: work * (1 - pct / 100), tbCost: work * 50, tbACost: work * pct / 2, tbPercentComplete: pct, ...more })

export const softwarePlan = () => [
  row('PF', 'Portfolio', 'Digital', '', '01-Dec-2026', '22-Jan-2027'),
  row('P1', 'Project', 'Website', 'PF', '01-Dec-2026', '22-Jan-2027', {
    tbWork: 232, tbAWork: 92, tbWorkRemaining: 140, tbCost: 11600, tbACost: 4600, tbPercentComplete: 40, blStart: '01-Dec-2026', blFinish: '19-Jan-2027',
    blFinishVariance: -3, blCost: 10000, blWork: 200, tbMDStatus: 'In Progress', tbMDHealthSchedule: 'Green',
    tbMDExecutiveSummary: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Vendor is late', marks: [{ type: 'bold' }] }, { type: 'text', text: ', design is holding.' }] }] }),
  }),
  task('A1', 'Design pages', 'P1', '01-Dec-2026', '11-Dec-2026', 72, 100, { tbAStart: '01-Dec-2026', tbAFinish: '11-Dec-2026' }),
  task('A2', 'Build pages', 'P1', '14-Dec-2026', '08-Jan-2027', 120, 17, { tbPredecessor: 'A1', tbAStart: '14-Dec-2026', blFinish: '05-Jan-2027', blFinishVariance: -3 }),
  task('A3', 'Load content', 'P1', '09-Dec-2026', '15-Dec-2026', 24, 0, { tbPredecessor: 'A1' }),
  task('A4', 'Test', 'P1', '11-Jan-2027', '21-Jan-2027', 16, 0, { tbPredecessor: 'A2', tbOwner: '' }),
  row('M1', 'Milestone', 'Project Finish', 'P1', '22-Jan-2027', '22-Jan-2027', { tbPredecessor: 'A4' }),
  row('R1', 'Task', 'Vendor delay', 'P1', '01-Dec-2026', '22-Jan-2027', { tbSubType: 'Risk', tbMDStatus: 'Open', tbMDScore: 16, tbMDRiskResponseStrategy: 'Mitigate' }),
  row('I1', 'Task', 'No test server', 'P1', '01-Dec-2026', '22-Jan-2027', { tbSubType: 'Issue', tbMDStatus: 'Open', tbMDImpact: 4, tbMDProbability: 2 }),
]

export const plantPlan = () => [
  row('PF', 'Portfolio', 'Plant', '', '02-Nov-2026', '18-Dec-2026'),
  row('P1', 'Project', 'Boiler', 'PF', '02-Nov-2026', '18-Dec-2026', { tbWork: 160, tbAWork: 80, tbWorkRemaining: 80, tbCost: 8000, tbACost: 4000, tbPercentComplete: 50 }),
  row('S1', 'Sub-Project', 'Replace', 'P1', '02-Nov-2026', '18-Dec-2026', { tbWork: 160 }),
  task('A1', 'Remove old boiler', 'S1', '02-Nov-2026', '27-Nov-2026', 80, 100, { tbAStart: '02-Nov-2026', tbAFinish: '27-Nov-2026' }),
  task('A2', 'Install new boiler', 'S1', '30-Nov-2026', '18-Dec-2026', 80, 0, { tbPredecessor: 'A1' }),
]
