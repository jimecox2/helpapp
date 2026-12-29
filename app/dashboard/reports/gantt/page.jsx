'use client'

import { useMemo, useState } from 'react'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import { FILTERS, FilterSelects, LevelSwitches, Select } from '@/components/Dashboard/Tbrun/filterParts'
import { RowID } from '@/app/dashboard/_components/RowReports'
import { barDates, dayIndex, defaultScale, GANTT_SCALES, ganttRange, ganttTicks } from '@/lib/reports/ganttScale'
import { applyFilters, cellText, isRiskIssueOrCr, toNumber, toTime } from '@/lib/reports/reportRows'
import { predecessorsOf } from '@/lib/reports/tbPredecessors'
import { formatReportDate } from '@/components/Dashboard/Tbrun/ReportParts'
import { cn } from '@/lib/utils'

/** Gantt Report of tbrun, view only: nothing can be dragged. Each pubset has its own report date line. */

const ROW = 28
const HEAD = 44
const PAGE = 300
const FILTER_LIST = ['pubset', 'portfolio', 'project', 'owner'].map(k => FILTERS[k])
// Bar and progress colour per level, the timebar colours of tbrun
const COLORS = { 1: ['#d9c2ae', '#8a5a36'], 2: ['#b7e0bb', '#2e7d32'], 3: ['#ffd9a3', '#c76a00'], 4: ['#b9d3fb', '#1f5fcc'], 5: ['#f3e3a1', '#a18300'] }
const keyOf = n => `${n.group.id}/${n.id}`

const Bar = ({ node, y, range, px }) => {
  const { row } = node
  const dates = barDates(row)
  if (!dates) return null
  const x = dayIndex(range.from, dates.start) * px
  const width = Math.max((dayIndex(dates.start, dates.finish) + 1) * px, 3)
  const [light, dark] = COLORS[node.level]
  const done = Math.min(Math.max(toNumber(row.tbPercentComplete) || 0, 0), 100)
  const [b1, b2] = [toTime(row.blStart), toTime(row.blFinish)]
  const isMilestone = row.tbType === 'Milestone'
  const tip = `${row.tbName} (${node.id})\n${isMilestone ? row.tbStart : `${row.tbStart} to ${row.tbFinish}, ${done}% complete`}${row.blFinish ? `\nBaseline ${row.blStart} to ${row.blFinish}` : ''}`
  return (
    <g><title>{tip}</title>
      <rect x={0} y={y} width={range.days * px} height={ROW} fill="transparent" />
      {b1 !== null && b2 !== null && !isMilestone && <rect x={dayIndex(range.from, b1) * px} y={y + 21} width={Math.max((dayIndex(b1, b2) + 1) * px, 2)} height={3} rx={1.5} fill="#6b7280" />}
      {isMilestone
        ? <path d={`M${x + px / 2} ${y + 5}l7 7l-7 7l-7 -7z`} fill="#111827" />
        : <><rect x={x} y={y + 5} width={width} height={13} rx={3} fill={light} stroke={dark} strokeWidth={0.75} />{done > 0 && <rect x={x} y={y + 5} width={width * done / 100} height={13} rx={3} fill={dark} />}</>}
      <text x={x + (isMilestone ? px / 2 + 11 : width + 5)} y={y + 15.5} fontSize={11} fill="#374151" stroke="#fff" strokeWidth={3} paintOrder="stroke">{isMilestone ? row.tbStart : `${done}%`}</text>
    </g>
  )
}

const Body = ({ tree }) => {
  const work = useMemo(() => tree.filter(n => !isRiskIssueOrCr(n.row)), [tree])
  const [picked, setPicked] = useState({})
  const [levels, setLevels] = useState([1, 2, 3, 4])
  const [scale, setScale] = useState('')
  const [links, setLinks] = useState(true)
  const [limit, setLimit] = useState(PAGE)
  const present = [1, 2, 3, 4, 5].filter(l => work.some(n => n.level === l))
  const inLevels = useMemo(() => work.filter(n => levels.includes(n.level)), [work, levels])
  const all = useMemo(() => applyFilters(inLevels, FILTER_LIST, picked), [inLevels, picked])
  const shown = all.slice(0, limit)
  const range = useMemo(() => ganttRange(all), [all])
  const used = scale || (range ? defaultScale(range.days) : 'weeks')
  const { px } = GANTT_SCALES[used]

  const controls = (
    <div className="mb-3 flex flex-wrap items-end gap-3">
      <Select label="Time scale" value={used} onChange={setScale}>{Object.entries(GANTT_SCALES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</Select>
      <FilterSelects filters={FILTER_LIST} nodes={inLevels} picked={picked} onPick={setPicked} />
      <div className="flex h-8 items-center gap-3 text-sm text-gray-800">
        <LevelSwitches choices={present} levels={levels} onChange={setLevels} />
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={links} onChange={e => setLinks(e.target.checked)} />Predecessor links</label>
      </div>
    </div>
  )
  if (!range) return <>{controls}<p className="text-sm text-gray-600">No bars with dates match these filters.</p></>

  const width = range.days * px + 80 // room for the label of a bar that ends on the last day
  const height = shown.length * ROW
  const ticks = ganttTicks(range, used)
  const at = new Map(shown.map((n, i) => [keyOf(n), i]))
  const arrows = !links ? [] : shown.flatMap((n, i) => predecessorsOf(n.row.tbPredecessor).flatMap(pred => {
    const from = at.get(`${n.group.id}/${pred}`)
    const [a, b] = [from !== undefined && barDates(shown[from].row), barDates(n.row)]
    if (!a || !b) return []
    const [x1, y1, x2, y2] = [(dayIndex(range.from, a.finish) + 1) * px, from * ROW + 11.5, dayIndex(range.from, b.start) * px, i * ROW + 11.5]
    const turn = Math.max(x1 + 5, x2 - 6)
    return [{ key: `${keyOf(n)}<${pred}`, late: b.start <= a.finish, d: x2 - 6 >= x1 + 5 ? `M${x1} ${y1}H${turn}V${y2}H${x2 - 2}` : `M${x1} ${y1}h5V${y2 + (y2 > y1 ? -ROW / 2 : ROW / 2) + 1}H${x2 - 7}V${y2}h5` }]
  }))
  // One line per run of rows with the same report date
  const lines = []
  shown.forEach((n, i) => {
    const last = lines[lines.length - 1]
    if (last && last.group === n.group) last.to = i + 1
    else lines.push({ group: n.group, from: i, to: i + 1 })
  })

  return (
    <>
      {controls}
      <div className="max-h-[78vh] overflow-auto rounded border border-gray-200 bg-white text-[13px] text-gray-800">
        <div className="sticky top-0 z-20 flex w-max border-b border-gray-300 bg-gray-100" style={{ height: HEAD }}>
          <div className="sticky left-0 z-10 flex w-[34rem] shrink-0 items-end border-r border-gray-300 bg-gray-100 pb-1.5 font-semibold text-gray-700">
            <span className="w-72 px-2">Name</span><span className="w-28 px-1">ID</span><span className="w-24 px-1">Start</span><span className="w-24 px-1">Finish</span>
          </div>
          <svg width={width} height={HEAD} aria-hidden>
            {ticks.top.map(t => <g key={t.day}><line x1={t.day * px} x2={t.day * px} y1={0} y2={HEAD} stroke="#9ca3af" /><text x={t.day * px + 4} y={15} fontSize={11} fontWeight={600} fill="#374151">{t.days * px > 30 ? t.label : ''}</text></g>)}
            {ticks.bottom.map(t => <g key={t.day}><line x1={t.day * px} x2={t.day * px} y1={22} y2={HEAD} stroke="#d1d5db" /><text x={t.day * px + 4} y={36} fontSize={11} fill="#4b5563">{t.days * px > 22 ? t.label : ''}</text></g>)}
          </svg>
        </div>
        <div className="flex w-max">
          <div className="sticky left-0 z-10 w-[34rem] shrink-0 border-r border-gray-300 bg-white">
            {shown.map(n => (
              <div key={keyOf(n)} className="flex items-center border-b border-gray-100" style={{ height: ROW }}>
                <span className={cn('w-72 truncate px-2', n.level < 3 && 'font-semibold')} style={{ paddingLeft: 8 + n.depth * 12 }} title={n.row.tbName}>{n.row.tbName}</span>
                <span className="w-28 overflow-hidden px-1"><RowID id={n.id} /></span>
                <span className="w-24 whitespace-nowrap px-1">{n.row.tbStart}</span>
                <span className="w-24 whitespace-nowrap px-1">{n.row.tbType !== 'Milestone' && cellText('tbFinish', n.row.tbFinish)}</span>
              </div>
            ))}
          </div>
          <svg width={width} height={height} role="img" aria-label="Schedule on a time scale. The dates of every bar are in the list beside it.">
            {ticks.bottom.map(t => <line key={t.day} x1={t.day * px} x2={t.day * px} y1={0} y2={height} stroke="#eef0f3" />)}
            {ticks.top.map(t => <line key={t.day} x1={t.day * px} x2={t.day * px} y1={0} y2={height} stroke="#d1d5db" />)}
            {shown.map((n, i) => <line key={keyOf(n)} x1={0} x2={width} y1={(i + 1) * ROW - 0.5} y2={(i + 1) * ROW - 0.5} stroke="#f3f4f6" />)}
            {lines.map(l => {
              const time = toTime(l.group.reportDate) ?? (l.group.reportDate ? new Date(l.group.reportDate).getTime() : null)
              const x = time === null ? -1 : dayIndex(range.from, time) * px
              return x < 0 || x > width ? null : <line key={l.from} x1={x} x2={x} y1={l.from * ROW} y2={l.to * ROW} stroke="#c62828" strokeWidth={1.5} strokeDasharray="5 3"><title>{`Report date ${formatReportDate(l.group.reportDate)}`}</title></line>
            })}
            {arrows.map(a => <path key={a.key} d={a.d} fill="none" stroke={a.late ? '#c62828' : '#6b7280'} strokeWidth={1} />)}
            {shown.map((n, i) => <Bar key={keyOf(n)} node={n} y={i * ROW} range={range} px={px} />)}
          </svg>
        </div>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
        <span>Dark part of a bar: % complete</span><span>Grey line under a bar: baseline</span><span>◆ Milestone</span><span className="text-red-700">Red dashed line: report date</span>{links && <span className="text-red-700">Red link: starts before its predecessor finishes</span>}
      </p>
      {all.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)} className="mt-2 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-100">Showing {limit} of {all.length}. Show more</button>}
    </>
  )
}

export default function GanttPage() {
  return <ReportPage href="/dashboard/reports/gantt" subtitle="The published schedule. Point at a bar for its dates. Change dates in the app and publish again." Body={Body} />
}
