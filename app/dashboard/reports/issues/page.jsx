'use client'

import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import RiskIssueTable from '@/components/Dashboard/Tbrun/RiskIssueTable'

const Body = ({ tree }) => <RiskIssueTable tree={tree} subType="issue" plural="issues" csvName="issues_log" />

export default function IssuesLogPage() {
  return <ReportPage href="/dashboard/reports/issues" subtitle="Every issue with its impact, status, owner and escalation." Body={Body} />
}
