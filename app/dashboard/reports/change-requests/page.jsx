'use client'

import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import RiskIssueTable from '@/components/Dashboard/Tbrun/RiskIssueTable'

const Body = ({ tree }) => <RiskIssueTable tree={tree} subType="change request" plural="change requests" csvName="change_requests" />

export default function ChangeRequestsPage() {
  return <ReportPage href="/dashboard/reports/change-requests" subtitle="Every change to scope, schedule or budget that was asked for, and where it stands." Body={Body} />
}
