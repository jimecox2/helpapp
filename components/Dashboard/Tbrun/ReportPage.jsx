'use client'

import { useMemo } from 'react'
import { Printer } from 'lucide-react'
import { useEnterpriseDashboardSource } from '@/app/dashboard/_hooks/useEnterpriseDashboardSource'
import { EnterpriseLoading, EnterpriseUnauthenticated, EnterpriseNoSource, EnterpriseError } from '@/app/dashboard/_components/EnterprisePageStates'
import { AssumedDateNote, formatReportDate, ReportHeader } from '@/components/Dashboard/Tbrun/ReportParts'
import { reportIcon } from '@/components/Dashboard/reportIcons'
import { reportGroups } from '@/lib/reports/reportCalendar'
import { REPORTS } from '@/lib/reports/reportList'
import { reportTree } from '@/lib/reports/reportRows'

/** "Report date 16-Dec-2026", or one per pubset: every project keeps its own (Jim, 23 Dec 2026). */
export const ReportDates = ({ groups }) => {
  const dates = [...new Set(groups.map(g => formatReportDate(g.reportDate)))]
  if (dates.length <= 1) return <b className="text-gray-800">Report date {dates[0] || 'not set'}</b>
  return <span><b className="text-gray-800">Report dates</b> {groups.slice(0, 6).map(g => `${g.name} ${formatReportDate(g.reportDate)}`).join(' · ')}{groups.length > 6 && ` and ${groups.length - 6} more`}</span>
}

export const PrintButton = () => (
  <button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-100 print:hidden">
    <Printer className="h-4 w-4" />Print
  </button>
)

/**
 * A view-only report on the dashboard data: loads it, shows the page states and the heading, whose name comes from
 * lib/reports/reportList.js, then renders `Body` with { source, groups, tree }.
 */
export default function ReportPage({ href, subtitle, Body }) {
  const report = REPORTS.find(r => r.href === href)
  const icon = reportIcon(report)
  const { dashboardSource, status, isLoading, error } = useEnterpriseDashboardSource({ autoPreprocess: false })
  const groups = useMemo(() => reportGroups(dashboardSource), [dashboardSource])
  const tree = useMemo(() => reportTree(groups), [groups])

  if (isLoading) return <EnterpriseLoading title={report.name} icon={icon} message="Loading the report..." />
  if (status === 'unauthenticated') return <EnterpriseUnauthenticated reportName={`the ${report.name}`} />
  if (error) return <EnterpriseError title={report.name} icon={icon} error={error} />
  if (!dashboardSource) return <EnterpriseNoSource title={report.name} icon={icon} />

  return (
    <div className="mx-auto max-w-[1800px] p-6 print:max-w-none print:p-0">
      <ReportHeader title={report.name} subtitle={subtitle || report.description} sourceName={dashboardSource.name}>
        <span className="text-sm text-gray-600"><ReportDates groups={groups} /></span>
      </ReportHeader>
      <AssumedDateNote groups={groups} />
      {tree.length === 0 ? <p className="text-sm text-gray-600">This source has no project data.</p> : <Body source={dashboardSource} groups={groups} tree={tree} />}
    </div>
  )
}
