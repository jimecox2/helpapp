'use client'

import { useMemo, useState } from 'react'
import { CalendarCheck } from 'lucide-react'
import { useEnterpriseDashboardSource } from '@/app/dashboard/_hooks/useEnterpriseDashboardSource'
import {
  EnterpriseLoading,
  EnterpriseUnauthenticated,
  EnterpriseNoSource,
  EnterpriseError,
} from '@/app/dashboard/_components/EnterprisePageStates'
import {
  AssumedDateNote, Figure, Muted, ProjectSelect, ReportButton, ReportHeader, ReportTable, SectionHeading,
} from '@/components/Dashboard/Tbrun/ReportParts'
import RichTextView, { hasRichText } from '@/components/Dashboard/Tbrun/RichTextView'
import { RowLinks } from '@/app/dashboard/_components/RowReports'
import { reportGroups, projectsOfGroups } from '@/lib/reports/reportCalendar'
import { buildWeeklyStatus } from '@/lib/reports/weeklyStatusEngine'
import { weeklyStatusText } from '@/lib/reports/weeklyStatusText'

/**
 * Weekly Status, the tbrun report (tbrunp scripts/reports/weeklyStatusReport.js), view only: the summaries
 * are written from the data and cannot be edited or saved here. Each project uses its own report date.
 */

const TITLE = 'Weekly Status'
const money = n => `$${Math.round(Number(n) || 0).toLocaleString('en-US')}`
const hours = n => `${Math.round(Number(n) || 0).toLocaleString('en-US')} h`
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const signed = (n, format) => `${n > 0 ? '+' : ''}${format(n)}`

const RAG = { green: 'bg-tbGreen text-white', amber: 'bg-tbOrange text-gray-900', yellow: 'bg-tbOrange text-gray-900', red: 'bg-red-700 text-white' }
const Rag = ({ colour }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${RAG[String(colour).toLowerCase()] || 'bg-gray-200 text-gray-900'}`}>{colour || 'Not set'}</span>
)
const Health = ({ label, health }) => (
  <div>
    <Muted>{label}</Muted> <Rag colour={health.colour} />
    {health.suggested && <Muted> suggested</Muted>}
    {health.dataSays && <><Muted> data suggests </Muted><Rag colour={health.dataSays} /></>}
  </div>
)

const Fact = ({ value, bad = false, children }) => (
  <div className="flex flex-col"><b className={bad ? 'text-red-700' : undefined}>{value}</b><Muted>{children}</Muted></div>
)

const Summary = ({ title, paragraphs, saved }) => (
  <>
    <SectionHeading note="from the project's data">{title}</SectionHeading>
    <div className="max-w-4xl space-y-1.5 rounded-md border border-gray-300 bg-white p-3 text-sm text-gray-800">
      {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
    </div>
    {hasRichText(saved) && (
      <div className="mt-2 max-w-4xl rounded-md border border-gray-200 bg-gray-50 p-3">
        <Muted>Written by the project manager</Muted>
        <RichTextView value={saved} />
      </div>
    )}
  </>
)

const nameOf = r => `${r.tbType === 'Milestone' ? '◆ ' : ''}${r.tbName || ''}`

const WorkList = ({ title, note, list, what, empty }) => (
  <>
    <SectionHeading note={note}>{title}</SectionHeading>
    <ReportTable columns={[{ label: 'ID' }, { label: 'Name' }, { label: 'Owner' }, { label: 'When' }]} empty={empty}
      rows={list.map(r => ({ key: r.tbID, cells: [r.tbID, nameOf(r), r.tbOwner, r[what]] }))} />
  </>
)

const Variance = ({ status }) => {
  const v = status.variance
  if (!v.hasBaseline) return <><SectionHeading>Variance to baseline</SectionHeading><p className="text-sm text-gray-500">No baseline for this project.</p></>
  const days = v.finishVar === null ? '' : v.finishVar < 0 ? `${-v.finishVar} work days late` : v.finishVar > 0 ? `${v.finishVar} work days early` : 'on baseline'
  return (
    <>
      <SectionHeading>Variance to baseline</SectionHeading>
      <div className="flex flex-wrap gap-6 text-sm">
        <Fact value={days}>finish: baseline {v.blFinish}, forecast {status.progress.finish}</Fact>
        <Fact value={v.costVar === null ? 'n/a' : signed(v.costVar, money)} bad={v.costVar > 0}>cost vs baseline {money(v.blCost)}</Fact>
        <Fact value={v.workVar === null ? 'n/a' : signed(v.workVar, hours)} bad={v.workVar > 0}>work vs baseline {hours(v.blWork)}</Fact>
      </div>
      {v.slipping.length > 0 && (
        <div className="mt-2">
          <Muted>Most behind baseline:</Muted>
          <ReportTable
            columns={[{ label: 'ID' }, { label: 'Name' }, { label: 'Baseline finish' }, { label: 'Forecast finish' }, { label: 'Work days late' }]}
            rows={v.slipping.map(r => ({ key: r.tbID, cells: [r.tbID, r.tbName, r.blFinish, r.tbFinish, <Figure key="d" value={-Number(r.blFinishVariance)} bad />] }))} />
        </div>
      )}
    </>
  )
}

const WeeklyStatusPage = () => {
  const { dashboardSource, status: sessionStatus, isLoading, error } = useEnterpriseDashboardSource({ autoPreprocess: false })
  const [picked, setPicked] = useState('')
  const [copied, setCopied] = useState('')

  const projects = useMemo(() => projectsOfGroups(reportGroups(dashboardSource)), [dashboardSource])
  const project = projects.find(p => p.tbID === picked) || projects[0]
  const status = useMemo(
    () => project && buildWeeklyStatus(project.group.rows, { projectID: project.tbID, statusDate: project.group.reportDate }),
    [project]
  )

  if (isLoading) return <EnterpriseLoading title={TITLE} icon={CalendarCheck} message="Building the weekly status..." />
  if (sessionStatus === 'unauthenticated') return <EnterpriseUnauthenticated reportName="the weekly status" />
  if (error) return <EnterpriseError title={TITLE} icon={CalendarCheck} error={error} />
  if (!dashboardSource) return <EnterpriseNoSource title={TITLE} icon={CalendarCheck} />
  if (!status) return <div className="container mx-auto p-6 text-gray-600">No Projects to report on.</div>

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(weeklyStatusText(status))
      setCopied('Copied. Paste it into an email.')
    } catch {
      setCopied('The browser would not copy. Select the text and copy it by hand.')
    }
  }

  const { project: p, progress, health, risks, issues, crs, score } = status
  return (
    <div className="container mx-auto p-6">
      <ReportHeader title={TITLE} name={<>{p.tbName} <RowLinks id={p.tbID} /></>} sourceName={dashboardSource.name}
        subtitle={<><b className="text-gray-800">Report date {status.reportDate}</b> · Owner {p.tbOwner || 'not set'} · Status {p.tbMDStatus || 'not set'}</>}>
        <ProjectSelect projects={projects} value={project.tbID} onChange={id => { setPicked(id); setCopied('') }} />
        <ReportButton onClick={copy} title="Copy the whole report as plain text, for an email">Copy as text</ReportButton>
        <span role="status" className="text-sm text-gray-600">{copied}</span>
      </ReportHeader>
      <AssumedDateNote groups={[project.group]} />

      <div className="my-2.5 flex flex-wrap gap-5 text-sm">
        <Health label="Overall" health={health.overall} />
        <Health label="Schedule" health={health.schedule} />
        <Health label="Cost" health={health.cost} />
        <Health label="Risks and issues" health={health.risk} />
      </div>

      <Summary title="Executive summary" paragraphs={status.drafts.executiveSummary} saved={p.tbMDExecutiveSummary} />
      <Summary title="Status summary" paragraphs={status.drafts.statusSummary} saved={p.tbMDStatusSummary} />

      <SectionHeading>Progress</SectionHeading>
      <div className="flex flex-wrap gap-6 text-sm">
        <Fact value={`${progress.percent}%`}>complete</Fact>
        <Fact value={`${progress.start} - ${progress.finish}`}>forecast dates</Fact>
        <Fact value={`${hours(progress.aWork)} of ${hours(progress.work)}`}>work done, {hours(progress.workRemaining)} to go</Fact>
        <Fact value={`${money(progress.aCost)} of ${money(progress.cost)}`}>cost spent</Fact>
        <Fact value={`${progress.complete} / ${progress.inProgress} / ${progress.notStarted}`}>tasks done / in progress / not started</Fact>
      </div>
      <p className="my-2 text-sm">
        <Muted>Finished in the last week ({status.weekAgo} to {status.reportDate}):</Muted>{' '}
        {progress.finishedThisWeek.map(r => `${r.tbID} ${r.tbName}`).join(', ') || 'none'}
      </p>

      <Variance status={status} />
      <WorkList title="Overdue" list={status.overdue} what="why" empty="Nothing overdue." />

      <SectionHeading note={`${plural(risks.length, 'open risk')}, ${plural(issues.length, 'open issue')}${crs.length ? `, ${plural(crs.length, 'open change request')}` : ''}`}>
        Top risks and issues
      </SectionHeading>
      <ReportTable empty="No open risks or issues."
        columns={['Type', 'ID', 'Name', 'Score', 'Status', 'Owner', 'Response'].map(label => ({ label }))}
        rows={[...risks.slice(0, 5), ...issues.slice(0, 5)].map(r => ({
          key: r.tbID,
          cells: [r.tbSubType, r.tbID, r.tbName, score(r) || '', r.tbMDStatus, r.tbOwner, r.tbMDRiskResponseStrategy || r.tbMDMitigationStatus || ''],
        }))} />

      <WorkList title="Next two weeks" note={`${status.reportDate} to ${status.horizon}`} list={status.nextTwoWeeks} what="what"
        empty="Nothing starts or finishes in the next two weeks." />
    </div>
  )
}

export default WeeklyStatusPage
