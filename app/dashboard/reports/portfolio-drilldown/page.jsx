'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import { FILTERS, FilterSelects, LEVEL_ROW } from '@/components/Dashboard/Tbrun/filterParts'
import { Tone } from '@/components/Dashboard/Tbrun/HealthDot'
import { RowID } from '@/app/dashboard/_components/RowReports'
import { applyFilters, cellText, isRiskIssueOrCr } from '@/lib/reports/reportRows'
import { cn } from '@/lib/utils'

/** Drilldown from Portfolio of tbrun, view only. */

const NUMBERS = [['Work days', 'tbDuration'], ['Cost', 'tbCost'], ['Actual cost', 'tbACost'], ['Cost left', 'tbCostRemaining'], ['Hours', 'tbWork'], ['Actual hours', 'tbAWork'], ['Hours left', 'tbWorkRemaining'], ['% done', 'tbPercentComplete']]
const OPEN_TO = [[1, 'Portfolios'], [2, 'Projects'], [3, 'Sub-Projects'], [4, 'Tasks'], [5, 'Everything']]
const FILTER_LIST = [FILTERS.pubset, FILTERS.portfolio, FILTERS.project]
const keyOf = n => `${n.group.id}/${n.id}`

const Body = ({ tree }) => {
  const [picked, setPicked] = useState({})
  // Bars whose children show; starts with the portfolios open
  const opened = level => new Set(tree.filter(n => n.children.length && n.level < level).map(keyOf))
  const [open, setOpen] = useState(() => opened(2))
  const work = useMemo(() => tree.filter(n => !isRiskIssueOrCr(n.row)), [tree])
  // A picked project keeps the portfolio above it
  const inFilter = useMemo(() => {
    const keep = new Set()
    for (const n of applyFilters(work, FILTER_LIST, picked)) for (let x = n; x; x = x.parent) keep.add(x)
    return work.filter(n => keep.has(n))
  }, [work, picked])
  const visible = inFilter.filter(n => { for (let x = n.parent; x; x = x.parent) if (!open.has(keyOf(x))) return false; return true })
  const toggle = n => setOpen(o => { const next = new Set(o); if (!next.delete(keyOf(n))) next.add(keyOf(n)); return next })

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3 print:hidden">
        <FilterSelects filters={FILTER_LIST} nodes={work} picked={picked} onPick={setPicked} />
        <div className="flex h-8 items-center gap-1 text-sm"><span className="mr-1 text-gray-600">Open to</span>
          {OPEN_TO.map(([level, label]) => <button key={level} type="button" onClick={() => setOpen(opened(level))} className="rounded border border-gray-300 bg-white px-2 py-1 text-gray-800 hover:bg-gray-100">{label}</button>)}
        </div>
      </div>
      <div className="max-h-[78vh] w-fit max-w-full overflow-auto rounded border border-gray-200 bg-white print:max-h-none print:overflow-visible">
        <table className="border-separate border-spacing-0 text-[13px] text-gray-800">
          <thead>
            <tr>{['Name', 'ID', 'Status', 'Start', 'Finish', ...NUMBERS.map(n => n[0]), 'Health'].map((h, i) => (
              <th key={h} className={cn('sticky top-0 z-10 whitespace-nowrap border-b border-gray-300 bg-gray-100 px-2 py-1.5 font-semibold text-gray-700', i > 4 && h !== 'Health' ? 'text-right' : 'text-left', i === 0 && 'left-0 z-20 min-w-80')}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {visible.map(n => {
              const parent = n.children.some(c => !isRiskIssueOrCr(c.row))
              const isOpen = open.has(keyOf(n))
              const Icon = isOpen ? ChevronDown : ChevronRight
              return (
                <tr key={keyOf(n)} className={LEVEL_ROW[n.level]}>
                  <td className="sticky left-0 z-[5] min-w-80 border-b border-gray-200 bg-inherit px-2 py-1" style={{ paddingLeft: 8 + n.depth * 18 }}>
                    <span className="flex items-start gap-1">
                      {parent
                        ? <button type="button" aria-expanded={isOpen} aria-label={`${isOpen ? 'Close' : 'Open'} ${n.row.tbName}`} onClick={() => toggle(n)} className="mt-0.5 rounded hover:bg-black/10"><Icon className="h-4 w-4" /></button>
                        : <span className="w-4 shrink-0" />}
                      <span className={n.level < 3 ? 'font-semibold' : undefined}>{n.row.tbType === 'Milestone' && '◆ '}{n.row.tbName}</span>
                    </span>
                  </td>
                  <td className="border-b border-gray-200 px-2 py-1"><RowID id={n.id} /></td>
                  <td className="whitespace-nowrap border-b border-gray-200 px-2 py-1">{cellText('tbMDStatus', n.row.tbMDStatus)}</td>
                  <td className="whitespace-nowrap border-b border-gray-200 px-2 py-1">{n.row.tbStart}</td>
                  <td className="whitespace-nowrap border-b border-gray-200 px-2 py-1">{n.row.tbFinish}</td>
                  {NUMBERS.map(([label, f]) => <td key={label} className="border-b border-gray-200 px-2 py-1 text-right tabular-nums">{cellText(f, n.row[f])}</td>)}
                  <td className="border-b border-gray-200 px-2 py-1">{n.level < 5 && <Tone value={cellText('tbMDHealthOverall', n.row.tbMDHealthOverall)} />}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default function PortfolioDrilldownPage() {
  return <ReportPage href="/dashboard/reports/portfolio-drilldown" Body={Body} />
}
