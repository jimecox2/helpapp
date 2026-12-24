'use client'

import { useMemo, useState } from 'react'
import ReportPage, { PrintButton } from '@/components/Dashboard/Tbrun/ReportPage'
import { formatReportDate } from '@/components/Dashboard/Tbrun/ReportParts'
import { Select } from '@/components/Dashboard/Tbrun/filterParts'
import PortfolioScoreCards from '@/components/Dashboard/Tbrun/PortfolioScoreCards'
import PortfolioStatus from '@/components/Dashboard/Tbrun/PortfolioStatus'
import { RowID } from '@/app/dashboard/_components/RowReports'
import { portfoliosOf } from '@/lib/reports/portfolioDetail'

/**
 * Portfolio Status and Balancing Report of tbrun, view only: one portfolio at a time, the first in the hierarchy to
 * start with. The same report is a tab of the Portfolio Detail Report.
 */

const Body = ({ source, groups }) => {
  const portfolios = useMemo(() => portfoliosOf(groups), [groups])
  const [picked, setPicked] = useState(null)
  const portfolio = portfolios.find(p => p.tbID === picked) || portfolios.find(p => p.bar) || portfolios[0]
  if (!portfolio) return <p className="text-sm text-gray-600">No portfolios or projects in this data.</p>
  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3 print:hidden">
        <Select label="Portfolio" value={portfolio.tbID} onChange={setPicked}>
          {portfolios.map(p => <option key={p.tbID} value={p.tbID}>{p.tbName}{p.tbID && ` (${p.tbID})`}</option>)}
        </Select>
        <PrintButton />
      </div>
      <div className="max-w-6xl rounded border border-gray-300 bg-white print:max-w-none print:border-0">
        <p className="flex flex-wrap items-center gap-x-4 px-4 py-3 text-gray-800">
          <b className="text-lg font-semibold text-gray-900">{portfolio.tbName}</b>
          {portfolio.bar && <><RowID id={portfolio.tbID} /><span className="text-sm">Report date {formatReportDate(portfolio.groups[0].reportDate)}</span></>}
        </p>
        <PortfolioStatus portfolio={portfolio} resources={source.tbresources || []} balance={<PortfolioScoreCards rows={portfolio.rows} />} />
      </div>
    </>
  )
}

export default function PortfolioStatusPage() {
  return <ReportPage href="/dashboard/reports/portfolio-status" Body={Body} />
}
