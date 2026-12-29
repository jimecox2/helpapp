import Link from 'next/link'
import { Figure, formatReportDate, Muted, ReportTable, SectionHeading } from '@/components/Dashboard/Tbrun/ReportParts'
import RichTextView, { hasRichText } from '@/components/Dashboard/Tbrun/RichTextView'
import { Tone } from '@/components/Dashboard/Tbrun/HealthDot'
import { predecessorsOf } from '@/lib/reports/tbPredecessors'
import { formatRiskScore } from '@/lib/reports/riskScoring'
import { executeScore, monthsOf, shortMoney, strategicScore } from '@/lib/reports/portfolioScorecards'
import {
  alignment, allocatedHours, approvedNotStarted, criticalProjects, financialsBy, financialSummary, healthCounts, poolByRole,
  projectNamer, proposals, riskLevel, riskProfile, taggedBars,
} from '@/lib/reports/portfolioDetail'

// The Portfolio Status and Balancing Report of tbrun (scripts/reports/tbComprehensivePortfolioReport.js), view only.
// Its section 8 balances are the PPM Analysis Score Cards tab; its resource grid is the Supply and Demand report.

const cols = (...labels) => labels.map(label => ({ label }))
const signed = v => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`
const score = v => (v ? v.toFixed(1) : 'Not set')
const hours = v => Math.round(v).toLocaleString('en-US')
const bold = r => (r.total ? 'bg-gray-50 font-semibold' : '')

const Part = ({ title, children }) => (
  <section><h3 className="mt-7 border-b border-gray-300 pb-1 text-lg font-semibold text-[#013cbb]">{title}</h3>{children}</section>
)
const Written = ({ title, value, empty }) => (
  <>{title && <SectionHeading>{title}</SectionHeading>}{hasRichText(value) ? <RichTextView value={value} /> : <p className="text-sm text-gray-500">{empty}</p>}</>
)
const Counts = ({ items }) => (
  <div className="flex flex-wrap gap-6 text-sm">
    {items.map(({ label, count, tone }) => <div key={label} className="flex flex-col"><b className="text-lg text-gray-900">{count}</b><Muted>{tone ? <Tone value={tone} /> : label}</Muted></div>)}
  </div>
)

const Money = ({ first, rows, empty, share }) => (
  <ReportTable empty={empty} columns={cols(first, 'Projects', 'Budget', ...(share ? ['% of budget'] : []), 'Baseline', 'Forecast', 'Forecast vs budget', 'Forecast vs baseline', 'Status')}
    rows={rows.map(r => ({
      key: r.name, className: bold(r),
      cells: [r.name, r.count, shortMoney(r.budget), ...(share ? [`${r.share.toFixed(1)}%`] : []), r.baseline ? shortMoney(r.baseline) : 'none', shortMoney(r.forecast),
        r.budget ? <Figure key="b" value={signed(r.budgetPct)} bad={r.budgetPct > 5} /> : 'no budget', r.baseline ? <Figure key="f" value={signed(r.baselinePct)} bad={r.baselinePct > 5} /> : 'no baseline',
        r.budget || r.baseline ? <Tone key="s" value={r.status} /> : ''],
    }))} />
)

const Tagged = ({ list, projectOf, empty }) => (
  <ReportTable empty={empty} columns={cols('ID', 'Project', 'Name', 'Baseline', 'Forecast', 'Status')}
    rows={list.map(({ row, status, tone }) => ({
      key: row.tbID, cells: [row.tbID, projectOf(row), row.tbName, row.blFinish ? formatReportDate(row.blFinish) : '', formatReportDate(row.tbFinish), <Tone key="s" value={tone}>{status}</Tone>],
    }))} />
)

const Inventory = ({ data, names, empty }) => (
  <>
    <Counts items={data.counts} />
    <div className="mt-2">
      <ReportTable empty={empty} columns={cols('ID', 'Project', 'Readiness', 'State', 'Start', 'Length', 'Strategic value', 'Budget', 'Forecast', 'Depends on')}
        rows={data.list.map(({ row, label }) => ({
          key: row.tbID,
          cells: [row.tbID, row.tbName, label, row.tbMDState, row.tbStart ? formatReportDate(row.tbStart) : 'not set', monthsOf(row) === null ? 'not set' : `${monthsOf(row)} months`,
            score(strategicScore(row)), shortMoney(Number(row.tbBudgetCost) || 0), shortMoney(Number(row.tbCost) || 0), predecessorsOf(row.tbPredecessor).map(id => names.get(id) || id).join(', ')],
        }))} />
    </div>
  </>
)

const Allocated = ({ rows, by, label }) => {
  const list = allocatedHours(rows, by)
  return (
    <>
      <SectionHeading note={list.length > 15 ? `the 15 with the most hours of ${list.length}` : undefined}>Hours by {label.toLowerCase()}</SectionHeading>
      <ReportTable empty="No allocations." columns={cols(label, 'Hours', 'Done', 'To go', '% done', 'Allocations')}
        rows={list.slice(0, 15).map(r => ({ key: r.name, cells: [r.name, hours(r.work), hours(r.done), hours(r.left), `${r.work ? Math.round(r.done / r.work * 100) : 0}%`, r.count] }))} />
    </>
  )
}

const RiskLevels = ({ title, first, list }) => (
  <>
    <SectionHeading>{title}</SectionHeading>
    <ReportTable columns={cols(first, 'High', 'Medium', 'Low', 'Not assessed', 'Total', 'High or medium')}
      rows={list.map(r => ({ key: r.name, cells: [r.name, r.high, r.medium, r.low, r.notAssessed, r.total, `${r.exposure}%`] }))} />
  </>
)
const RISK_TONES = { high: 'Red', medium: 'Yellow', low: 'Green' }
const RiskTable = ({ list, projectOf, empty }) => (
  <ReportTable empty={empty} columns={cols('ID', 'Risk', 'Project', 'Score', 'Probability', 'Impact', 'Category', 'Mitigation', 'Owner')}
    rows={list.map(r => ({
      key: r.tbID, cells: [r.tbID, r.tbName, projectOf(r), <Tone key="s" value={RISK_TONES[riskLevel(r)]}>{formatRiskScore(r.tbMDScore)}</Tone>, r.tbMDProbability, r.tbMDImpact, r.tbMDRiskCategory, r.tbMDMitigationStatus || 'Not started', r.tbOwner],
    }))} />
)

/** @param {ReactNode} balance - the score cards, when they are not already a tab beside the report */
const PortfolioStatus = ({ portfolio, resources, balance }) => {
  const { bar, rows } = portfolio
  const projectOf = projectNamer(rows)
  const names = new Map(rows.map(r => [String(r.tbID), r.tbName]))
  const counts = healthCounts(rows)
  const risks = riskProfile(rows)
  return (
    <div className="border-t border-gray-300 px-4 pb-6">
      {bar && <Part title="1. Executive summary"><Written value={bar.tbMDExecutiveSummary} empty="No executive summary written." /></Part>}

      <Part title="2. Portfolio performance">
        <SectionHeading note="projects only; percentages compare the projects that have a budget or baseline">Financial summary</SectionHeading>
        <Money first="Category" rows={financialSummary(rows)} />
        <SectionHeading note="by investment initiative">Benefits forecast</SectionHeading>
        <Money first="Benefit type" rows={financialsBy(rows, 'tbMDInvestmentInitiative')} empty="No project has an Investment Initiative." />
        <SectionHeading note="by investment strategy">Strategic alignment</SectionHeading>
        <Money first="Strategic pillar" share rows={financialsBy(rows, 'tbMDInvestmentStrategy')} empty="No project has an Investment Strategy." />
        {bar && <Written title="Financial commentary" value={bar.tbMDFinancialCommentary} empty="No commentary written." />}
      </Part>

      <Part title="3. Project status">
        <SectionHeading note={`overall health of all ${counts.total} projects`}>Status summary</SectionHeading>
        <Counts items={[['Green', counts.green], ['Yellow', counts.yellow], ['Red', counts.red], ['Not assessed', counts.notAssessed]].map(([label, count]) => ({ label, count, tone: label }))} />
        <SectionHeading note="priority is Immediate and overall health is yellow or red">Critical projects requiring attention</SectionHeading>
        <ReportTable empty="No project needs attention now." columns={cols('ID', 'Project', 'Health', 'Phase', 'Budget', 'Forecast', 'Over budget', 'Calendar days late', 'Decision required')}
          rows={criticalProjects(rows).map(({ row, budget, cost, overBudget, daysLate, baselined }) => ({
            key: row.tbID,
            cells: [row.tbID, row.tbName, <Tone key="h" value={row.tbMDHealthOverall} />, row.tbMDPhase, shortMoney(budget), shortMoney(cost), budget ? <Figure key="o" value={signed(overBudget)} bad={overBudget > 5} /> : 'no budget',
              baselined ? <Figure key="d" value={daysLate} bad={daysLate > 5} /> : 'no baseline',
              hasRichText(row.tbMDDecisionsRequired) ? <RichTextView key="r" value={row.tbMDDecisionsRequired} /> : row.tbMDDecisionStrategic || ''],
          }))} />
        <SectionHeading>Key project milestones</SectionHeading>
        <Tagged list={taggedBars(rows, 'Key Milestones', ['Milestone'])} projectOf={projectOf} empty='No key milestones. Tag milestones with "Key Milestones" in the Show In field.' />
      </Part>

      <Part title="4. Approved, not started">
        <SectionHeading note="projects in the Planning phase, ready ones first, then by start date">Readiness and start sequence</SectionHeading>
        <Inventory data={approvedNotStarted(rows)} names={names} empty="No projects in the Planning phase." />
      </Part>

      <Part title="5. New initiatives (proposals)">
        <SectionHeading note="projects in the Initiating phase">Proposals</SectionHeading>
        <Inventory data={proposals(rows)} names={names} empty="No projects in the Initiating phase." />
      </Part>

      <Part title="6. Resource management">
        <SectionHeading note="the whole resource pool: people against the capacity of the Generic resources">Resource pool by role</SectionHeading>
        <ReportTable empty="No resource pool was published with this data." columns={cols('Role', 'People', 'Capacity', 'People / capacity', 'Status')}
          rows={poolByRole(resources).map(r => ({ key: r.name, cells: [r.name, r.people, r.capacity, r.ratio === null ? '' : `${r.ratio}%`, r.status] }))} />
        <Allocated rows={rows} by="role" label="Role" />
        <Allocated rows={rows} by="project" label="Project" />
        <Allocated rows={rows} by="resource" label="Resource" />
        <p className="mt-2 text-sm">For capacity against demand per month see <Link className="text-tbBlue underline" href="/dashboard/reports/supply-demand">Supply and Demand Grids</Link>.</p>
        {bar && <Written title="Resource commentary" value={bar.tbMDResourceCommentary} empty="No commentary written." />}
      </Part>

      <Part title="7. Risk management">
        {risks.summary.total === 0 ? <p className="mt-2 text-sm text-gray-500">No risks in this portfolio.</p> : (
          <>
            <SectionHeading note='tagged "Key Risks" in Show In'>Key risks</SectionHeading>
            <RiskTable list={risks.key} projectOf={projectOf} empty="No risks are tagged." />
            <SectionHeading note="worst score first">Top 5 risks</SectionHeading>
            <RiskTable list={risks.top} projectOf={projectOf} empty="No risk has a score." />
            <RiskLevels title="Risks by project" first="Project" list={[...risks.byProject, risks.summary]} />
            <RiskLevels title="Risks by category" first="Category" list={risks.byCategory} />
            <RiskLevels title="Risks by mitigation status" first="Mitigation status" list={risks.byMitigation} />
          </>
        )}
      </Part>

      <Part title="8. Portfolio optimization">
        <SectionHeading note="active projects; final score = 60 % strategic value + 40 % ability to execute">Strategic alignment analysis</SectionHeading>
        <ReportTable empty="No active projects." columns={cols('ID', 'Project', 'State / phase', 'Selected', 'Objective', 'Strategy', 'Initiative', 'Category', 'Strategic value', 'Ability to execute', 'Final score')}
          rows={alignment(rows).map(({ row, final }) => ({
            key: row.tbID, cells: [row.tbID, row.tbName, [row.tbMDState, row.tbMDPhase].filter(Boolean).join(' / '), row.tbMDYesNoSelector, row.tbMDInvestmentObjective, row.tbMDInvestmentStrategy, row.tbMDInvestmentInitiative, row.tbMDInvestmentCategory, score(strategicScore(row)), score(executeScore(row)), score(final)],
          }))} />
        {balance ? <><SectionHeading>Portfolio balance</SectionHeading>{balance}</> : <p className="mt-2"><Muted>The balance of the portfolio is on the PPM Analysis Score Cards tab.</Muted></p>}
      </Part>

      {bar && <Part title="9. Portfolio decisions required"><Written value={bar.tbMDDecisionsRequired} empty="No decisions written." /></Part>}

      <Part title={bar ? '10. Forward look' : '9. Forward look'}>
        {bar && <Written title="Key portfolio recommendations" value={bar.tbMDKeyRecommendations} empty="No recommendations written." />}
        <SectionHeading>Upcoming key deliverables</SectionHeading>
        <Tagged list={taggedBars(rows, 'Key Deliverables', ['Task', 'Milestone'])} projectOf={projectOf} empty='No key deliverables. Tag tasks or milestones with "Key Deliverables" in the Show In field.' />
      </Part>
    </div>
  )
}

export default PortfolioStatus
