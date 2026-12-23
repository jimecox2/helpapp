'use client'

import { Fragment, useMemo, useState } from 'react'
import { Route } from 'lucide-react'
import { useEnterpriseDashboardSource } from '@/app/dashboard/_hooks/useEnterpriseDashboardSource'
import {
  EnterpriseLoading,
  EnterpriseUnauthenticated,
  EnterpriseNoSource,
  EnterpriseError,
} from '@/app/dashboard/_components/EnterprisePageStates'
import {
  AssumedDateNote, Figure, formatReportDate, Muted, ProjectSelect, ReportHeader, ReportTable, SectionHeading,
} from '@/components/Dashboard/Tbrun/ReportParts'
import { reportGroups, projectsOfGroups } from '@/lib/reports/reportCalendar'
import { analyzeSchedule } from '@/lib/reports/criticalPathEngine'

/**
 * Critical Path Analysis, the tbrun report (tbrunp scripts/reports/criticalPathReport.js), view only: fixes are
 * suggested here and made in the app. Each project uses the report date and holidays of its own pubset.
 */

const TITLE = 'Critical Path Analysis'
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const nameOf = x => `${x.milestone ? '◆ ' : ''}${x.pinned ? '📌 ' : ''}${x.tbName}`

const PROJECT_COLUMNS = [
  { label: 'Project' },
  { label: 'Report date', title: "The project's own report date, from the pubset it was published in" },
  { label: 'Project finish', title: "The Project Finish milestone's date (◆). ⚠ = no such milestone: the Project bar's finish is used." },
  { label: 'Forecast finish' },
  { label: 'Project float (wd)', title: 'Work days between the forecast finish (last task) and the project finish. Negative: the tasks run past the project finish.' },
  { label: 'Longest path (wd)' }, { label: 'Critical' }, { label: 'Problems' }, { label: 'Stale' },
]
const FLOAT_COLUMNS = [
  { label: 'ID' }, { label: 'Name' }, { label: 'Project' }, { label: 'Predecessor' }, { label: 'Start' }, { label: 'Finish' }, { label: 'Duration' },
  { label: 'Total float', title: "Work days it can slip before the project's finish moves" },
  { label: 'Free float', title: 'Work days it can slip before its next task has to move' },
  { label: 'Critical' },
]
const ISSUE_COLUMNS = ['ID', 'Name', 'Project', 'Problem', 'Detail', 'Suggested fix'].map(label => ({ label }))

const LongestPath = ({ project, byId }) => {
  const chain = project.longestPath.map(id => byId.get(id)).filter(Boolean)
  return (
    <div className="mb-2.5 mt-1 text-sm">
      <b>{project.tbName}</b>{' '}
      <Muted>{project.longestPathWorkDays} work days, {chain[0]?.tbStart || ''} to {project.pathFinish}{project.finishMilestone ? ', the Project Finish milestone' : ''}</Muted>
      <div>
        {chain.map((x, i) => (
          <Fragment key={x.tbID}>
            {i > 0 && <span className="mx-1.5 text-gray-500">→</span>}
            <span title={`${x.tbStart} to ${x.tbFinish}, float ${x.totalFloat}`}
              className={`my-0.5 inline-block rounded-md border px-2 py-0.5 text-[13px] ${x.critical ? 'border-red-300 bg-red-50' : 'border-transparent bg-gray-100'}`}>
              {x.milestone ? '◆ ' : ''}{x.pinned ? '📌 ' : ''}{x.tbID} {x.tbName}
            </span>
          </Fragment>
        ))}
        {chain.length === 1 && <Muted> Only one item: link the tasks in the app (see No predecessor / No successor below) to get a real path.</Muted>}
      </div>
    </div>
  )
}

const CriticalPathPage = () => {
  const { dashboardSource, status: sessionStatus, isLoading, error } = useEnterpriseDashboardSource({ autoPreprocess: false })
  const [picked, setPicked] = useState('')

  const groups = useMemo(() => reportGroups(dashboardSource), [dashboardSource])
  // One analysis per pubset: each has its own report date and holidays
  const all = useMemo(() => {
    const parts = groups.map(g => ({ g, a: analyzeSchedule(g.rows, { statusDate: g.reportDate, holidays: g.holidays }) }))
    const projects = parts.flatMap(({ g, a }) => a.projects.map(p => ({ ...p, group: g }))).sort((x, y) => x.tbName.localeCompare(y.tbName))
    return { projects, problems: parts.flatMap(x => x.a.problems), stale: parts.flatMap(x => x.a.stale) }
  }, [groups])

  if (isLoading) return <EnterpriseLoading title={TITLE} icon={Route} message="Working out the critical path..." />
  if (sessionStatus === 'unauthenticated') return <EnterpriseUnauthenticated reportName="the critical path" />
  if (error) return <EnterpriseError title={TITLE} icon={Route} error={error} />
  if (!dashboardSource) return <EnterpriseNoSource title={TITLE} icon={Route} />

  const mine = x => !picked || x.projectID === picked
  const projects = all.projects.filter(p => !picked || p.tbID === picked)
  const activities = projects.flatMap(p => p.activities)
  const byId = new Map(activities.map(a => [a.tbID, a]))
  const projectName = new Map(all.projects.map(p => [p.tbID, p.tbName]))
  const withoutFinish = projects.filter(p => p.finishWarning)
  const issueRows = list => list.filter(mine).map((x, i) => ({
    key: `${x.tbID}-${x.problem}-${i}`,
    cells: [x.tbID, x.tbName, projectName.get(x.projectID), <b key="p">{x.problem}</b>, x.detail, x.fix ? x.fix.label : <Muted key="f">Fix by hand</Muted>],
  }))
  const problems = issueRows(all.problems)
  const stale = issueRows(all.stale)
  const dates = [...new Set(projects.map(p => formatReportDate(p.group.reportDate)))]

  return (
    <div className="container mx-auto p-6">
      <ReportHeader title={TITLE} sourceName={dashboardSource.name}
        subtitle="Longest path, project float and task float in work days, from the predecessor links and the dates as drawn. Plus schedule problems and stale data. Fix them in the app and publish again.">
        <ProjectSelect allLabel="All projects" projects={projectsOfGroups(groups).filter(p => projectName.has(p.tbID))} value={picked} onChange={setPicked} />
        <span className="text-sm font-medium text-gray-800">
          {dates.length > 1 ? 'Report date: see each project below' : `Report date ${dates[0] || 'not set'}`}
        </span>
      </ReportHeader>
      <AssumedDateNote groups={projects.map(p => p.group)} />

      <SectionHeading>Projects</SectionHeading>
      {withoutFinish.length > 0 && (
        <p className="mb-2.5 rounded border border-amber-300 bg-amber-50 px-2.5 py-2 text-sm text-amber-900">
          ⚠ {withoutFinish.map(p => p.tbName).join(', ')}: no Project Finish milestone, so the Project finish date is used instead. Add a milestone
          named, for example, &quot;Project Finish&quot; or &quot;Contract Finish&quot; on the last date of the Project.
        </p>
      )}
      <ReportTable columns={PROJECT_COLUMNS} empty="No Projects with Tasks or Milestones to analyse." rows={projects.map(p => ({
        key: p.tbID,
        cells: [
          <Fragment key="n"><button type="button" className="text-blue-700 hover:underline" onClick={() => setPicked(p.tbID)}>{p.tbName}</button> <Muted>{p.tbID}</Muted></Fragment>,
          `${formatReportDate(p.group.reportDate)}${p.group.assumed ? ' ⚠' : ''}`,
          <span key="f" title={p.finishMilestone ? `From the Project Finish milestone ${p.finishMilestone.tbID} ${p.finishMilestone.tbName}` : p.finishWarning}>
            {p.projectFinish} {p.finishMilestone ? <Muted>◆</Muted> : <span className="text-amber-700">⚠</span>}
          </span>,
          p.forecastFinish,
          p.projectFloat === null ? '' : <Figure key="pf" value={p.projectFloat} />,
          <Fragment key="l">{p.longestPathWorkDays} <Muted>({plural(p.longestPath.length, 'item')})</Muted></Fragment>,
          `${p.criticalCount} of ${p.activities.length}`, p.problemCount, p.staleCount,
        ],
      }))} />

      {projects.length > 0 && (
        <>
          <SectionHeading>Longest path</SectionHeading>
          {projects.map(p => <LongestPath key={p.tbID} project={p} byId={byId} />)}

          <SectionHeading note="(work days; red rows are critical)">Task float</SectionHeading>
          <ReportTable columns={FLOAT_COLUMNS} rows={activities.map(x => ({
            key: x.tbID,
            className: x.critical ? 'bg-red-50' : '',
            cells: [x.tbID, nameOf(x), projectName.get(x.projectID), x.predecessor, x.tbStart, x.tbFinish, x.duration,
              <Figure key="t" value={x.totalFloat} />, <Figure key="f" value={x.freeFloat} />, x.critical ? 'Yes' : ''],
          }))} />
        </>
      )}

      <SectionHeading note={problems.length ? `(${problems.length})` : ''}>Schedule problems</SectionHeading>
      <ReportTable columns={ISSUE_COLUMNS} rows={problems} empty="Nothing wrong found." />

      <SectionHeading note={stale.length ? `(${stale.length})` : ''}>Stale data against the report date{dates.length === 1 ? ` ${dates[0]}` : ' of each project'}</SectionHeading>
      <ReportTable columns={ISSUE_COLUMNS} rows={stale} empty="Nothing stale." />
    </div>
  )
}

export default CriticalPathPage
