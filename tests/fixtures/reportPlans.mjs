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

const alloc = (id, resID, owner, role, parent, start, finish, work) =>
  row(id, 'Allocation', owner, parent, start, finish, { tbWork: work, tbCalendar: '8', tbResID: resID, tbOwner: owner, tbMDPrimaryRole: role, tbMDDepartment: 'Engineering', tbMDLocation: 'Ottawa' })

/** Allocations to add to a plan; ids and parents belong to softwarePlan() and plantPlan(). */
export const softwareAllocations = () => [
  alloc('L1', '700', 'Joe Invent', 'Developer', 'A2', '14-Dec-2026', '08-Jan-2027', 120),
  alloc('L2', '700', 'Joe Invent', 'Developer', 'A4', '11-Jan-2027', '21-Jan-2027', 100),
  alloc('L3', '701', 'Ann Test', 'Tester', 'A4', '11-Jan-2027', '05-Feb-2027', 80),
].map(r => ({ ...r, tbL2: 'Website' }))
export const plantAllocations = () => [alloc('L1', '702', 'Bob Weld', 'Welder', 'A2', '30-Nov-2026', '18-Dec-2026', 90)].map(r => ({ ...r, tbL2: 'Boiler' }))

const person = (tbResID, tbResName, tbResPrimaryRole, more = {}) =>
  ({ tbResID, tbResName, tbResPrimaryRole, tbResLabourType: 'Human', tbResResourceCalendar: '8', tbResQuantity: '1.00', tbResStart: null, tbResFinish: null, tbResDaysNotAvailableByMonth: null, ...more })
export const pool = () => [
  person('700', 'Joe Invent', 'Developer', { tbResDaysNotAvailableByMonth: '15Jan27-3, 21Jun27-15' }),
  person('701', 'Ann Test', 'Tester', { tbResResourceCalendar: '7.5', tbResFinish: '15/Mar/27' }),
  person('702', 'Bob Weld', 'Welder'),
  person('810', 'Developer', 'Developer', { tbResLabourType: 'Generic', tbResQuantity: '2' }),
  person('811', 'Tester', 'Tester', { tbResLabourType: 'Generic', tbResQuantity: '1' }),
]

/** A Costbars portfolio with scores, budgets, phases, risks and tags. */
export const costbarsPlan = () => {
  const project = (id, name, start, finish, more) => row(id, 'Project', name, 'PF', start, finish, { tbMDStatus: 'New', tbMDState: 'Approved', tbMDPhase: 'Planning', ...more })
  const risk = (id, parent, score, more = {}) => row(id, 'Task', `Risk ${id}`, parent, '01-Dec-2026', '30-Dec-2026', { tbSubType: 'Risk', tbMDScore: score, ...more })
  return [
    row('PF', 'Portfolio', 'Growth', '', '01-Dec-2026', '30-Nov-2028', { tbHierarchyOrder: '01', tbMDHealthOverall: 'Yellow', tbCost: 900000, tbMDDescription: 'Growth projects', tbMDExecutiveSummary: '<p>Two projects need money</p>' }),
    project('P1', 'New store', '01-Dec-2026', '31-Mar-2027', { tbMDStatus: 'In Progress', tbMDPhase: 'Executing', tbMDPriority: 'Immediate', tbMDHealthOverall: 'Red', tbBudgetCost: 100000, blCost: 110000, tbCost: 121000, tbWork: 1200, blFinish: '01-Mar-2027',
      tbMDPriorityStrategic: 85, tbMDCostbarsScore: 62, tbMDInvestmentStrategy: 'Digital', tbMDInvestmentObjective: 'Grow the Business', tbMDInvestmentCategory: 'Revenue', tbMDInvestmentInitiative: 'Sales' }),
    project('P2', 'Payroll', '04-Jan-2027', '30-Sep-2027', { tbBudgetCost: 300000, blCost: 300000, tbCost: 290000, tbWork: 2500, tbPredecessor: 'P1',
      tbMDPriorityStrategic: 64.5, tbMDCostbarsScore: 41, tbMDInvestmentStrategy: 'Efficiency', tbMDInvestmentObjective: 'Run the Business', tbMDInvestmentCategory: 'Cost', tbMDInvestmentInitiative: 'Savings' }),
    project('P3', 'New market', '01-Feb-2027', '30-Nov-2028', { tbMDState: 'Awaiting Review', tbMDPhase: 'Initiating', tbCost: 480000, tbWork: 600,
      tbMDPriorityStrategic: 45, tbMDInvestmentStrategy: 'Digital', tbMDInvestmentObjective: 'Transform the Business', tbMDHealthOverall: 'Green' }),
    project('P4', 'Old idea', '', '', { tbMDPhase: 'Initiating', tbMDHealth: 'Blocked', tbWork: 90 }),
    project('P5', 'Finished', '01-Jan-2026', '30-Jun-2026', { tbMDStatus: 'Closed', tbMDPhase: 'Closing', tbMDPriorityStrategic: 90 }),
    task('A1', 'Fit out', 'P1', '01-Dec-2026', '31-Jan-2027', 600, 50, { tbMDStatus: 'In Progress', tbBudgetCost: 50000, tbMDInvestmentStrategy: 'Digital', tbMDShowIn: '["Key Deliverables"]' }),
    row('M1', 'Milestone', 'Doors open', 'P1', '31-Mar-2027', '31-Mar-2027', { tbMDShowIn: 'Key Milestones, Other', blFinish: '01-Mar-2027' }),
    risk('R1', 'P1', 20, { tbMDShowIn: 'Key Risks', tbMDRiskCategory: 'Supplier' }), risk('R2', 'P1', 6), risk('R3', 'P2', 3), risk('R4', 'P3', 0),
  ]
}
