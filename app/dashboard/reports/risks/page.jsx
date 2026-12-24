'use client'

import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import RiskIssueTable from '@/components/Dashboard/Tbrun/RiskIssueTable'

const Body = ({ tree }) => <RiskIssueTable tree={tree} subType="risk" plural="risks" csvName="risk_register" />

export default function RiskRegisterPage() {
  return <ReportPage href="/dashboard/reports/risks" subtitle="Worst score first: probability times impact, 1 to 25, higher is worse." Body={Body} />
}
