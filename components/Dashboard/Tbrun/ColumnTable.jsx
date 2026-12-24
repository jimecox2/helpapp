'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { pickColumnSets } from '@/lib/reports/columnConfig'
import { applyFilters, cellText, compareCells, isBadVariance, kindOf, tableCsv } from '@/lib/reports/reportRows'
import { RowID } from '@/app/dashboard/_components/RowReports'
import { Tone } from '@/components/Dashboard/Tbrun/HealthDot'
import { FILTERS, FilterSelects, LEVEL_ROW, LevelSwitches, SearchBox, Select } from '@/components/Dashboard/Tbrun/filterParts'

// The tabular report of tbrun, view only: pick a set of columns, filter, switch levels, sort, download. ID and Name
// stay in view while the other columns scroll.

const PAGE = 200
const LONG = 160

const Cell = ({ field, value }) => {
  const text = cellText(field, value)
  if (!text) return null
  if (kindOf(field) === 'health') return <Tone value={text} />
  if (isBadVariance(field, value)) return <span className="font-semibold text-red-700">{text}</span>
  return text.length > LONG ? <span title={text.slice(0, 1000)}>{text.slice(0, LONG)}…</span> : text
}

/**
 * @param {Object[]} nodes - from reportTree(), already in the order to show
 * @param {string[]} sets - keys of COLUMN_SETS (lib/reports/columnConfig.js), the first is shown
 * @param {string[]} filters - keys of FILTERS
 * @param {number[]} levels - levels switched on at the start; levelChoices = the switches offered (none = no switches)
 * @param {ReactNode} children - more switches of the report, in the filter row
 */
export default function ColumnTable({ nodes, sets, filters: filterKeys, levels: startLevels = [1, 2, 3, 4, 5], levelChoices = [], csvName, empty = 'Nothing matches these filters.', children }) {
  const COLUMN_SETS = useMemo(() => pickColumnSets(...sets), [sets])
  const [set, setSet] = useState(sets[0])
  const [picked, setPicked] = useState({})
  const [name, setName] = useState('')
  const [order, setOrder] = useState('')
  const [levels, setLevels] = useState(startLevels)
  const [sort, setSort] = useState(null)
  const [limit, setLimit] = useState(PAGE)

  const combined = useMemo(() => new Set(nodes.map(n => n.group.id)).size > 1, [nodes])
  const filters = useMemo(() => [...(combined ? ['pubset'] : []), ...filterKeys].map(k => FILTERS[k]), [combined, filterKeys])
  const config = COLUMN_SETS[set].config
  const columns = useMemo(() => Object.entries(config).filter(([f]) => f !== 'tbID' && f !== 'tbName').map(([field, c]) => ({ field, title: c.title, width: parseInt(c.width, 10) || 80 })), [config])

  const present = levelChoices.filter(l => nodes.some(n => n.level === l))
  const inLevels = useMemo(() => (levelChoices.length ? nodes.filter(n => levels.includes(n.level)) : nodes), [nodes, levels, levelChoices.length])
  const shown = useMemo(() => {
    const find = name.trim().toLowerCase()
    const list = applyFilters(inLevels, filters, picked).filter(({ id, row }) =>
      (!find || String(row.tbName || '').toLowerCase().includes(find) || id.toLowerCase().includes(find)) && (!order.trim() || String(row.tbHierarchyOrder || '').startsWith(order.trim())))
    return sort ? [...list].sort((a, b) => compareCells(sort.field, a.row[sort.field], b.row[sort.field], sort.direction)) : list
  }, [inLevels, filters, picked, name, order, sort])

  const sortBy = field => setSort(sort?.field !== field ? { field, direction: 1 } : sort.direction === 1 ? { field, direction: -1 } : null)
  const filtered = name || order || Object.values(picked).some(Boolean)
  const download = () => {
    const csv = tableCsv([{ field: 'tbID', title: 'ID' }, { field: 'tbName', title: 'Name' }, ...columns], shown.map(n => n.row))
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
    Object.assign(document.createElement('a'), { href: url, download: `${csvName}.csv` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const head = ({ field, title, className, style }) => (
    <th key={field} aria-sort={sort?.field === field ? (sort.direction === 1 ? 'ascending' : 'descending') : 'none'} style={style}
      className={cn('sticky top-0 z-10 border-b border-gray-300 bg-gray-100 px-2 py-1.5 text-left align-bottom font-semibold text-gray-700', className)}>
      <button type="button" className="inline-flex items-center gap-1 text-left hover:text-[#013cbb]" onClick={() => sortBy(field)}>
        {title}{sort?.field === field && (sort.direction === 1 ? <ArrowUp className="h-3 w-3 shrink-0" /> : <ArrowDown className="h-3 w-3 shrink-0" />)}
      </button>
    </th>
  )

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3 print:hidden">
        {sets.length > 1 && (
          <Select label="Columns" value={set} onChange={setSet}>
            {Object.entries(COLUMN_SETS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
          </Select>
        )}
        <SearchBox label="Name or ID" value={name} onChange={setName} />
        <SearchBox label="Hierarchy No." value={order} onChange={setOrder} className="w-28" />
        <FilterSelects filters={filters} nodes={inLevels} picked={picked} onPick={setPicked} />
        {filtered && <button type="button" className="h-8 text-sm text-blue-700 hover:underline" onClick={() => { setPicked({}); setName(''); setOrder('') }}>Clear filters</button>}
        {children}
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-sm print:hidden">
        {present.length > 1 && <LevelSwitches choices={present} levels={levels} onChange={setLevels} />}
        <span className="text-gray-600">{shown.length.toLocaleString('en-US')} row{shown.length === 1 ? '' : 's'}</span>
        <button type="button" onClick={download} disabled={!shown.length} className="rounded border border-gray-300 bg-white px-3 py-1 text-gray-800 hover:bg-gray-100 disabled:opacity-50">Export CSV</button>
      </div>

      {shown.length === 0 ? <p className="text-sm text-gray-600">{empty}</p> : (
        <div className="max-h-[75vh] max-w-full overflow-auto rounded border border-gray-200 bg-white print:max-h-none print:overflow-visible">
          <table className="border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr>
                {head({ field: 'tbID', title: 'ID', className: 'left-0 z-20 min-w-36' })}
                {head({ field: 'tbName', title: 'Name', className: 'left-36 z-20 min-w-72 border-r' })}
                {columns.map(c => head({ ...c, className: ['money', 'number'].includes(kindOf(c.field)) ? 'text-right' : undefined, style: { minWidth: Math.min(Math.max(c.width, 70), 260) } }))}
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, limit).map(node => (
                <tr key={`${node.group.id}/${node.id}`} className={cn('text-gray-800', LEVEL_ROW[node.level])}>
                  <td className="sticky left-0 z-[5] w-36 min-w-36 border-b border-gray-200 bg-inherit px-2 py-1 align-top"><RowID id={node.id} /></td>
                  <td className={cn('sticky left-36 z-[5] min-w-72 max-w-72 border-b border-r border-gray-200 bg-inherit px-2 py-1 align-top', node.level < 3 && 'font-semibold')}
                    style={sort || !levelChoices.length ? undefined : { paddingLeft: 8 + (node.level - 1) * 12 }}>{node.row.tbName}</td>
                  {columns.map(({ field }) => (
                    <td key={field} className={cn('max-w-xs border-b border-gray-200 px-2 py-1 align-top', ['money', 'number'].includes(kindOf(field)) && 'text-right tabular-nums', kindOf(field) === 'date' && 'whitespace-nowrap')}>
                      <Cell field={field} value={node.row[field]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + 5 * PAGE)} className="mt-2 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-100 print:hidden">
          Showing {limit.toLocaleString('en-US')} of {shown.length.toLocaleString('en-US')}. Show more
        </button>
      )}
    </>
  )
}
