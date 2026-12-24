'use client'

import { useMemo, useState } from 'react'
import moment from 'moment'
import { Activity } from 'lucide-react'
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useEnterpriseDashboardSource } from '@/app/dashboard/_hooks/useEnterpriseDashboardSource'
import {
  EnterpriseLoading,
  EnterpriseUnauthenticated,
  EnterpriseNoSource,
  EnterpriseError,
} from '@/app/dashboard/_components/EnterprisePageStates'
import { AssumedDateNote, formatReportDate, ProjectSelect, ReportHeader, ReportTable, SectionHeading } from '@/components/Dashboard/Tbrun/ReportParts'
import { RowLinks } from '@/app/dashboard/_components/RowReports'
import { reportGroups } from '@/lib/reports/reportCalendar'
import { burndownBars, publishedCharts, reportDateLabel, seriesOfBars, seriesOfChart } from '@/lib/reports/burndown'

/**
 * Burndown, the tbrun chart (tbrunp scripts/tbkanbanBurndown.js), view only: the chart the user ran and published,
 * or the same curve worked out from the published bars. Rules: lib/reports/burndown.js.
 */

const TITLE = 'Burndown Charts'
const PLANNED = 'Planned (Baseline)'
const FORECAST = 'Current Forecast'
const FROM_BARS = 'bars'
const hours = v => (v === null || v === undefined ? '' : `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} h`)
const axisDate = label => moment(label, 'YYYY-MM-DD').format('DD-MMM')
const longDate = label => moment(label, 'YYYY-MM-DD').format('DD-MMM-YYYY')

const BurndownPage = () => {
  const { dashboardSource, status: sessionStatus, isLoading, error } = useEnterpriseDashboardSource({ autoPreprocess: false })
  const [picked, setPicked] = useState('')
  const [snapshot, setSnapshot] = useState('')

  const groups = useMemo(() => reportGroups(dashboardSource), [dashboardSource])
  const bars = useMemo(() => burndownBars(groups), [groups])
  const charted = useMemo(() => new Map(bars.map(b => [b.tbID, publishedCharts(dashboardSource?.tbcharts, b, groups)])), [bars, groups, dashboardSource])
  const entry = bars.find(b => b.tbID === picked) || bars.find(b => charted.get(b.tbID).length > 0) || bars[0]

  if (isLoading) return <EnterpriseLoading title={TITLE} icon={Activity} message="Loading the burndown..." />
  if (sessionStatus === 'unauthenticated') return <EnterpriseUnauthenticated reportName="the burndown" />
  if (error) return <EnterpriseError title={TITLE} icon={Activity} error={error} />
  if (!dashboardSource) return <EnterpriseNoSource title={TITLE} icon={Activity} />
  if (!entry) return <div className="container mx-auto p-6 text-gray-600">No Project or sprint with tasks to burn down.</div>

  const charts = charted.get(entry.tbID)
  const chart = snapshot === FROM_BARS ? null : charts.find(c => c.reportDate === snapshot) || charts[0]
  const series = chart ? seriesOfChart(chart) : seriesOfBars(entry)
  const reportDate = chart?.reportDate || moment(new Date(entry.group.reportDate)).format('YYYY-MM-DD')
  const line = series && reportDateLabel(reportDate, series.points)

  return (
    <div className="container mx-auto p-6">
      <ReportHeader title={TITLE} name={<>{entry.tbName} <RowLinks id={entry.tbID} /></>} sourceName={dashboardSource.name}
        subtitle={<><b className="text-gray-800">Report date {formatReportDate(`${reportDate}T00:00:00`)}</b> · {formatReportDate(entry.bar.tbStart)} to {formatReportDate(entry.bar.tbFinish)}</>}>
        <ProjectSelect projects={bars} value={entry.tbID} onChange={id => { setPicked(id); setSnapshot('') }} />
        {charts.length > 0 && (
          <select aria-label="Report date" value={chart?.reportDate || FROM_BARS} onChange={e => setSnapshot(e.target.value)}
            className="h-8 rounded border border-[#6ea0f0] bg-gray-50 px-1 text-sm text-gray-800">
            {charts.map(c => <option key={c.reportDate} value={c.reportDate}>Published chart, report date {longDate(c.reportDate)}</option>)}
            <option value={FROM_BARS}>From the published task bars</option>
          </select>
        )}
      </ReportHeader>
      {!chart && <AssumedDateNote groups={[entry.group]} />}
      <p className="mb-3 max-w-4xl text-sm text-gray-600">
        {chart
          ? 'The chart as it was run in the app and published.'
          : 'Worked out from the published task bars with the rules of the app: each task burns evenly over its own work days.'}
      </p>

      {!series ? <p className="text-sm text-gray-500">No work to burn down: check the dates of the bar and the hours of its tasks in the app.</p> : (
        <>
          <div className="max-w-5xl rounded-md border border-gray-200 bg-white p-4">
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={series.points} margin={{ top: 24, right: 24, left: 8, bottom: 4 }}>
                <CartesianGrid vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="label" tickFormatter={axisDate} tick={{ fontSize: 12, fill: '#4b5563' }} minTickGap={24} />
                <YAxis domain={[0, 'auto']} tick={{ fontSize: 12, fill: '#4b5563' }} label={{ value: 'Hours remaining', angle: -90, position: 'insideLeft', fill: '#4b5563', fontSize: 12 }} />
                <Tooltip labelFormatter={longDate} formatter={v => hours(v)} />
                <Legend verticalAlign="top" height={56} formatter={name => <span className="text-sm text-gray-700">{name}</span>} />
                {series.hasPlanned && <Line name={PLANNED} dataKey="planned" stroke="#e91e63" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 5 }} connectNulls isAnimationActive={false} />}
                <Line name={FORECAST} dataKey="forecast" stroke="#257de0" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
                {line && <ReferenceLine x={line} stroke="#b91c1c" label={{ value: 'Report Date', position: 'top', fill: '#374151', fontSize: 12 }} />}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {!series.hasPlanned && <p className="mt-2 text-sm text-gray-500">No baseline for these tasks, so only the Current Forecast is shown.</p>}
          {series.outside.length > 0 && (
            <p className="mt-2 max-w-4xl text-sm text-amber-800">
              Outside the dates of this bar: {series.outside.map(o => `${o.tbName || o.tbID} (${o.hours} h)`).join(', ')}. Their hours are counted on the first or last day.
            </p>
          )}
          <SectionHeading note="hours remaining at the start of each day">Numbers</SectionHeading>
          <ReportTable columns={[{ label: 'Date' }, ...(series.hasPlanned ? [{ label: PLANNED }] : []), { label: FORECAST }]}
            rows={series.points.map(p => ({ key: p.label, className: p.label === line ? 'bg-red-50' : '', cells: [longDate(p.label), ...(series.hasPlanned ? [hours(p.planned)] : []), hours(p.forecast)] }))} />
        </>
      )}
    </div>
  )
}

export default BurndownPage
