'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, FolderKanban } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEnterpriseDashboardSource } from '@/app/dashboard/_hooks/useEnterpriseDashboardSource'
import {
  EnterpriseLoading,
  EnterpriseUnauthenticated,
  EnterpriseNoSource,
  EnterpriseError,
} from '@/app/dashboard/_components/EnterprisePageStates'
import { AssumedDateNote, Figure, formatReportDate, Muted, ReportHeader, ReportTable } from '@/components/Dashboard/Tbrun/ReportParts'
import RichTextView, { hasRichText } from '@/components/Dashboard/Tbrun/RichTextView'
import PortfolioStatus from '@/components/Dashboard/Tbrun/PortfolioStatus'
import PortfolioScoreCards from '@/components/Dashboard/Tbrun/PortfolioScoreCards'
import { HealthDot } from '@/components/Dashboard/Tbrun/HealthDot'
import { reportGroups } from '@/lib/reports/reportCalendar'
import { portfoliosOf } from '@/lib/reports/portfolioDetail'

/**
 * Portfolio Detail Report, the tbrun report (tbrunp scripts/reports/portfolioDetailReport.js), view only: one card
 * per portfolio with the status report and the PPM score cards (the former Balanced Scorecard) behind two tabs.
 */

const TITLE = 'Portfolio Detail Report'
const TABS = { status: 'Portfolio Status and Balancing Report', scorecards: 'PPM Analysis Score Cards' }
const HEALTH = ['Overall', 'Scope', 'Schedule', 'Cost', 'Hours', 'Risk', 'Issues']

const num = v => Number(v) || 0
const n1 = v => num(v).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const cur = v => `${num(v) < 0 ? '-' : ''}$${Math.round(Math.abs(num(v))).toLocaleString('en-US')}`
const date = v => (v ? formatReportDate(v) : '')

const CostHours = ({ bar }) => {
  const baselined = Boolean(bar.blStart || bar.blFinish)
  const over = (f, p, format) => baselined && <Figure value={format(num(f) - num(p))} bad={num(f) > num(p)} />
  const planned = v => (baselined ? v : '')
  const rows = [
    ['Planned', date(bar.blStart), date(bar.blFinish), planned(n1(bar.blDuration)), planned(cur(bar.blCost)), planned(cur(bar.blCostRemaining)), planned(n1(bar.blWork)), planned(n1(bar.blWorkRemaining)), planned(`${n1(bar.blPercentComplete)}%`)],
    ['Forecast', date(bar.tbStart), date(bar.tbFinish), n1(bar.tbDuration), cur(bar.tbCost), cur(bar.tbCostRemaining), n1(bar.tbWork), n1(bar.tbWorkRemaining), `${n1(bar.tbPercentComplete)}%`],
    ['Actual', date(bar.tbAStart), date(bar.tbAFinish), '', cur(bar.tbACost), '', n1(bar.tbAWork), '', ''],
    ['Forecast less planned', bar.blStartVariance != null && `${bar.blStartVariance} days`, bar.blFinishVariance != null && `${bar.blFinishVariance} days`, over(bar.tbDuration, bar.blDuration, n1),
      over(bar.tbCost, bar.blCost, cur), over(bar.tbCostRemaining, bar.blCostRemaining, cur), over(bar.tbWork, bar.blWork, n1), over(bar.tbWorkRemaining, bar.blWorkRemaining, n1), ''],
  ]
  return (
    <>
      <ReportTable columns={['', 'Start', 'Finish', 'Work days', 'Cost', 'Cost left', 'Hours', 'Hours left', '% complete'].map(label => ({ label }))}
        rows={rows.filter((r, i) => baselined || i === 1 || i === 2).map(cells => ({ key: cells[0], cells }))} />
      <Muted>{baselined ? 'Start and finish differences are work days: a minus is later than planned.' : 'No baseline for this portfolio.'}</Muted>
    </>
  )
}

const PortfolioCard = ({ portfolio, combined, tab, onTab, resources }) => {
  const { bar, rows, groups } = portfolio
  const count = rows.filter(r => r.tbType === 'Project').length
  const projects = `${count} project${count === 1 ? '' : 's'}`
  return (
    <article className="overflow-hidden rounded-md border border-gray-300 bg-white shadow-sm">
      <div className="space-y-3 p-4">
        <div>
          <h2 className="text-lg font-medium text-gray-900">
            {bar && <><span className="mr-2 rounded bg-tbBlue px-1.5 py-0.5 text-xs text-white">Portfolio</span>{portfolio.tbID} - </>}{portfolio.tbName}
          </h2>
          <p className="text-sm text-gray-600">
            {bar
              ? <><b className="text-gray-800">Report date {formatReportDate(groups[0].reportDate)}</b>{combined && ` · ${groups[0].name}`} · {projects}</>
              : <>Every project of the source: {projects} from {groups.length} pubset{groups.length === 1 ? '' : 's'}</>}
          </p>
        </div>
        {bar && (
          <>
            {hasRichText(bar.tbMDDescription) && <RichTextView value={bar.tbMDDescription} />}
            <div className="flex flex-wrap gap-5">
              {HEALTH.map(h => <HealthDot key={h} label={h} value={bar[`tbMDHealth${h}`]} />)}
            </div>
            <CostHours bar={bar} />
            <p className="flex flex-wrap gap-x-5 gap-y-1 border-t border-gray-200 pt-2 text-sm text-gray-800">
              {[['Owner', bar.tbOwner], ['Status', bar.tbMDStatus], ['State', bar.tbMDState], ['Stage', bar.tbMDStage], ['Category', bar.tbMDRiskCategory],
                ['Schedule health', bar.tbMDHealth], ['Priority', bar.tbMDPriority], ['Escalation', bar.tbMDEscalationLevel]].map(([label, value]) => (
                <span key={label}><Muted>{label}:</Muted> {value || 'not set'}</span>
              ))}
            </p>
          </>
        )}
      </div>
      <div className="grid border-t border-gray-300 sm:grid-cols-2">
        {Object.entries(TABS).map(([key, label]) => (
          <button key={key} type="button" aria-expanded={tab === key} onClick={() => onTab(tab === key ? null : key)}
            className={cn('flex items-center justify-center gap-1 px-3 py-2 text-sm font-medium', tab === key ? 'bg-tbBlue text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200')}>
            {tab === key ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}{label}
          </button>
        ))}
      </div>
      {tab === 'status' && <PortfolioStatus portfolio={portfolio} resources={resources} />}
      {tab === 'scorecards' && <PortfolioScoreCards rows={rows} />}
    </article>
  )
}

const PortfolioDetailPage = () => {
  const { dashboardSource, status: sessionStatus, isLoading, error } = useEnterpriseDashboardSource({ autoPreprocess: false })
  const [open, setOpen] = useState(null)
  const groups = useMemo(() => reportGroups(dashboardSource), [dashboardSource])
  const portfolios = useMemo(() => portfoliosOf(groups), [groups])

  if (isLoading) return <EnterpriseLoading title={TITLE} icon={FolderKanban} message="Building the portfolio cards..." />
  if (sessionStatus === 'unauthenticated') return <EnterpriseUnauthenticated reportName="the portfolio detail report" />
  if (error) return <EnterpriseError title={TITLE} icon={FolderKanban} error={error} />
  if (!dashboardSource) return <EnterpriseNoSource title={TITLE} icon={FolderKanban} />

  return (
    <div className="container mx-auto p-6">
      <ReportHeader title={TITLE} sourceName={dashboardSource.name} subtitle="Open a card for its status report or its score cards." />
      <AssumedDateNote groups={groups} />
      {portfolios.length === 0 && <p className="text-sm text-gray-600">No portfolios or projects in this data.</p>}
      <div className="max-w-6xl space-y-5">
        {portfolios.map(p => (
          <PortfolioCard key={p.tbID} portfolio={p} combined={groups.length > 1} resources={dashboardSource.tbresources || []}
            tab={open?.id === p.tbID ? open.tab : null} onTab={tab => setOpen(tab && { id: p.tbID, tab })} />
        ))}
      </div>
    </div>
  )
}

export default PortfolioDetailPage
