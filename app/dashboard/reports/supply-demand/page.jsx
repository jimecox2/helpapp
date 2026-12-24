'use client'

import { useMemo, useState } from 'react'
import { Gauge } from 'lucide-react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { cn } from '@/lib/utils'
import { useEnterpriseDashboardSource } from '@/app/dashboard/_hooks/useEnterpriseDashboardSource'
import {
  EnterpriseLoading,
  EnterpriseUnauthenticated,
  EnterpriseNoSource,
  EnterpriseError,
} from '@/app/dashboard/_components/EnterprisePageStates'
import { AssumedDateNote, formatReportDate, ReportButton, ReportHeader } from '@/components/Dashboard/Tbrun/ReportParts'
import { reportGroups } from '@/lib/reports/reportCalendar'
import { allocationsOf, buildPeriods, demandRows, overload, summaryRows, supplyDemandCsv } from '@/lib/reports/supplyDemand'

/**
 * Supply and Demand, the grids the Allocator opens in tbrun (tbrunp scripts/tbResourceGridsMain.js), view only.
 * Rules: lib/reports/supplyDemand.js. Demand comes from every pubset of the source, supply from its one resource pool.
 */

const TITLE = 'Supply and Demand Grids'
const GROUPINGS = { Project: 'Projects', ResourceName: 'Resources', Role: 'Roles', Department: 'Departments', Location: 'Locations' }
const HEADINGS = { Project: 'Project', ResourceName: 'Resource', Role: 'Role', Department: 'Department', Location: 'Location' }
const SUMMARY = [
  { key: 'target', label: 'Supply Target', className: 'bg-purple-50 text-purple-900', title: 'Planned capacity from the Generic resources: quantity x calendar x work days.' },
  { key: 'pool', label: 'Supply Pool', className: 'bg-blue-50 text-blue-900', title: 'Real capacity of the Human resources: calendar x available work days, less days off.' },
  { key: 'hiring', label: 'Variance (ST-SP)', className: 'bg-orange-50 text-gray-900', bad: v => v > 0.01, title: 'Supply Target - Supply Pool. Positive: hire more.' },
  { key: 'demand', label: 'Demand', className: 'bg-green-50 text-green-900', title: 'All allocations in the grid below.' },
  { key: 'capacity', label: 'Variance (SP-D)', className: 'bg-yellow-50 text-gray-900', bad: v => v < -0.01, title: 'Supply Pool - Demand. Negative: more work than people.' },
]
// Validated categorical order; the eighth and later rows are summed as Other
const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2']
const OTHER = '#9ca3af'
const fixed = v => v.toFixed(2)

const Choice = ({ legend, options, value, onChange }) => (
  <fieldset className="flex items-center gap-3">
    <legend className="sr-only">{legend}</legend>
    {options.map(o => (
      <label key={o} className="flex cursor-pointer items-center gap-1 text-sm">
        <input type="radio" name={legend} checked={value === o} onChange={() => onChange(o)} /> {o}
      </label>
    ))}
  </fieldset>
)

const Picker = ({ label, value, onChange, children }) => (
  <select aria-label={label} value={value} onChange={e => onChange(e.target.value)} className="h-8 max-w-56 rounded border border-gray-300 bg-white px-1 text-sm text-gray-800">{children}</select>
)

const first = 'sticky left-0 z-10 min-w-52 whitespace-nowrap px-3 py-1.5 text-left'

const Grid = ({ rows, summary, options, periods }) => (
  <div className="max-h-[75vh] overflow-auto rounded border border-gray-200 bg-white">
    <table className="border-collapse text-xs">
      <thead>
        <tr className="bg-gray-100 text-gray-700">
          <th className={cn(first, 'bg-gray-100')}>{HEADINGS[options.groupBy]}</th>
          {periods.map(p => <th key={p.key} className="whitespace-nowrap px-2 py-1.5 text-right font-semibold">{p.label}</th>)}
        </tr>
        {SUMMARY.map(s => (
          <tr key={s.key} className={s.className}>
            <th title={s.title} className={cn(first, s.className, 'font-bold')}>{s.label} ({options.unit})</th>
            {summary[s.key].map((v, i) => <td key={periods[i].key} className={cn('px-2 py-1.5 text-right font-bold', s.bad?.(v) && 'text-red-700')}>{fixed(v)}</td>)}
          </tr>
        ))}
      </thead>
      <tbody>
        {rows.map(r => (
          <tr key={r.id} className="border-t border-gray-100">
            <th className={cn(first, 'bg-white font-medium text-gray-900')}>
              {r.name}{r.id !== r.name && <span className="font-normal text-gray-500"> {r.id}</span>}
              {options.groupBy === 'Project' && <span className="block font-normal text-gray-500">Report date {formatReportDate(r.reportDate)}</span>}
            </th>
            {r.values.map((v, i) => {
              const over = v > 0 && overload(r, i, options)
              return (
                <td key={periods[i].key} title={over === 'missing' ? 'This role has no Generic resource, or more than one, in the pool' : over ? 'Over capacity' : undefined}
                  className={cn('px-2 py-1.5 text-right text-gray-900', !v && 'text-gray-400', over && 'font-bold text-red-700')}>{fixed(v)}</td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const Chart = ({ rows, order, summary, periods, unit }) => {
  const named = order.slice(0, COLORS.length)
  const shown = rows.filter(r => named.includes(r.id))
  const rest = rows.filter(r => !named.includes(r.id))
  const data = periods.map((p, i) => ({
    label: p.label,
    ...Object.fromEntries(shown.map(r => [`r${named.indexOf(r.id)}`, r.values[i]])),
    other: rest.reduce((t, r) => t + r.values[i], 0),
    pool: summary.pool[i],
  }))
  return (
    <div className="rounded-md border border-gray-200 bg-white p-4">
      <ResponsiveContainer width="100%" height={440}>
        <ComposedChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#4b5563' }} minTickGap={16} />
          <YAxis tick={{ fontSize: 12, fill: '#4b5563' }} label={{ value: unit, angle: -90, position: 'insideLeft', fill: '#4b5563', fontSize: 12 }} />
          <Tooltip formatter={v => fixed(Number(v))} />
          <Legend verticalAlign="top" formatter={name => <span className="text-sm text-gray-700">{name}</span>} />
          {shown.map(r => <Bar key={r.id} stackId="demand" name={r.name} dataKey={`r${named.indexOf(r.id)}`} fill={COLORS[named.indexOf(r.id)]} stroke="#fff" maxBarSize={36} isAnimationActive={false} />)}
          {rest.length > 0 && <Bar stackId="demand" name={`Other (${rest.length})`} dataKey="other" fill={OTHER} stroke="#fff" maxBarSize={36} isAnimationActive={false} />}
          <Line name="Supply Pool" dataKey="pool" type="step" stroke="#111827" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

const SupplyDemandPage = () => {
  const { dashboardSource, status: sessionStatus, isLoading, error } = useEnterpriseDashboardSource({ autoPreprocess: false })
  const [unit, setUnit] = useState('FTE')
  const [timeframe, setTimeframe] = useState('Monthly')
  const [groupBy, setGroupBy] = useState('Project')
  const [view, setView] = useState('Grid')
  const [role, setRole] = useState('')
  const [search, setSearch] = useState('')

  const groups = useMemo(() => reportGroups(dashboardSource), [dashboardSource])
  const allocations = useMemo(() => allocationsOf(groups), [groups])
  const report = useMemo(() => {
    if (!allocations.length) return null
    const pool = Array.isArray(dashboardSource.tbresources) ? dashboardSource.tbresources : []
    // One calendar for all: it starts at the earliest report date of the projects with allocations
    const from = allocations.map(a => new Date(a.reportDate)).sort((a, b) => a - b)[0]
    const periods = buildPeriods(from, timeframe)
    // With a role picked, supply is that role's too, so the variances compare like with like
    const resources = role ? pool.filter(r => r.tbResPrimaryRole === role) : pool
    const options = { periods, unit, timeframe, groupBy, resources }
    const all = demandRows(allocations, { ...options, resources: pool })
    const mine = role ? demandRows(allocations.filter(a => a.role === role), { ...options, resources: pool }) : all
    const rows = mine.filter(r => `${r.name} ${r.id}`.toLowerCase().includes(search.trim().toLowerCase()))
    const total = r => r.values.reduce((t, v) => t + v, 0)
    // Colours belong to the biggest rows of the whole source, so a filter never repaints them
    const order = [...all].sort((a, b) => total(b) - total(a)).map(r => r.id)
    return { from, periods, options, rows, order, summary: summaryRows(rows, options), poolSize: pool.length }
  }, [allocations, dashboardSource, unit, timeframe, groupBy, role, search])

  if (isLoading) return <EnterpriseLoading title={TITLE} icon={Gauge} message="Working out supply and demand..." />
  if (sessionStatus === 'unauthenticated') return <EnterpriseUnauthenticated reportName="supply and demand" />
  if (error) return <EnterpriseError title={TITLE} icon={Gauge} error={error} />
  if (!dashboardSource) return <EnterpriseNoSource title={TITLE} icon={Gauge} />
  if (!report) {
    return (
      <div className="container mx-auto p-6">
        <ReportHeader title={TITLE} sourceName={dashboardSource.name} subtitle="Capacity of the resource pool against the work allocated to it" />
        <p className="max-w-3xl text-sm text-gray-700">
          This data has no allocations. Allocate resources to tasks in Timebars or Costbars and publish again. Agilebars has no allocations.
        </p>
      </div>
    )
  }

  const { periods, options, rows, order, summary } = report
  const roles = [...new Set(allocations.map(a => a.role))].sort()
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob(['\ufeff', supplyDemandCsv(summary, rows, options)], { type: 'text/csv;charset=utf-8' }))
    Object.assign(document.createElement('a'), { href: url, download: `supply_demand_${timeframe}_${unit}.csv`.toLowerCase() }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container mx-auto p-6">
      <ReportHeader title={TITLE} sourceName={dashboardSource.name}
        subtitle={<>Capacity of the resource pool against the work allocated to it. <b className="text-gray-800">Starts at report date {formatReportDate(report.from)}</b>{groups.length > 1 && ', the earliest of the projects'}.</>}>
        <Choice legend="Unit" options={['Hours', 'FTE']} value={unit} onChange={setUnit} />
        <span className="text-gray-300">|</span>
        <Choice legend="Timeframe" options={['Weekly', 'Monthly']} value={timeframe} onChange={setTimeframe} />
        <span className="text-gray-300">|</span>
        <Choice legend="View" options={['Grid', 'Stacked chart']} value={view} onChange={setView} />
        <Picker label="Group by" value={groupBy} onChange={setGroupBy}>
          {Object.entries(GROUPINGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Picker>
        <Picker label="Role" value={role} onChange={setRole}>
          <option value="">All roles</option>
          {roles.map(r => <option key={r}>{r}</option>)}
        </Picker>
        <input type="search" aria-label={`Search ${GROUPINGS[groupBy].toLowerCase()}`} placeholder={`Search ${GROUPINGS[groupBy].toLowerCase()}`} value={search} onChange={e => setSearch(e.target.value)}
          className="h-8 w-44 rounded border border-gray-300 px-2 text-sm" />
        <ReportButton onClick={exportCsv}>Export CSV</ReportButton>
      </ReportHeader>
      <AssumedDateNote groups={groups} />
      {report.poolSize === 0 && <p className="mb-3 text-sm text-amber-800">No resource pool was published with this data, so supply is zero.</p>}
      {view === 'Grid'
        ? <Grid rows={rows} summary={summary} options={options} periods={periods} />
        : <Chart rows={rows} order={order} summary={summary} periods={periods} unit={unit} />}
    </div>
  )
}

export default SupplyDemandPage
