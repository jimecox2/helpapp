'use client'

import { useMemo, useState } from 'react'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import { CostHours, Facts, HealthLights } from '@/components/Dashboard/Tbrun/BarParts'
import { FILTERS, FilterSelects, LEVEL_ROW, LevelSwitches, SearchBox } from '@/components/Dashboard/Tbrun/filterParts'
import RichTextView, { hasRichText } from '@/components/Dashboard/Tbrun/RichTextView'
import { RowID } from '@/app/dashboard/_components/RowReports'
import { applyFilters, isRiskIssueOrCr } from '@/lib/reports/reportRows'
import { cn } from '@/lib/utils'

/** Detail Cards of tbrun, view only: a card per bar, projects to start with. */

const PAGE = 25
const FILTER_LIST = ['pubset', 'portfolio', 'project', 'status', 'state', 'pm', 'owner'].map(k => FILTERS[k])
const TEXTS = [['Description', 'tbMDDescription'], ['Status summary', 'tbMDStatusSummary'], ['Executive summary', 'tbMDExecutiveSummary'], ['Notes', 'tbMDNotes']]
const ALLOCATION = [['Resource', 'tbOwner'], ['Role', 'tbMDPrimaryRole'], ['Hours a day', 'tbCalendar'], ['% allocated', 'tbPercentTimeOn'], ['Department', 'tbMDDepartment']]

const BarCard = ({ node }) => {
  const { row } = node
  const above = []
  for (let x = node.parent; x; x = x.parent) above.unshift(x.row.tbName)
  const texts = TEXTS.filter(([, f]) => hasRichText(row[f]))
  return (
    <article className="overflow-hidden rounded-md border border-gray-300 bg-white shadow-sm">
      <header className={cn('border-b border-gray-200 px-4 py-2.5', LEVEL_ROW[node.level])}>
        {above.length > 0 && <p className="text-xs text-gray-500">{above.join(' › ')}</p>}
        <h2 className="flex flex-wrap items-center gap-x-3 text-base font-semibold text-gray-900">
          {row.tbName}<span className="text-sm font-normal text-gray-700">{row.tbSubType && row.tbSubType !== row.tbType ? `${row.tbType}, ${row.tbSubType}` : row.tbType}</span>
          <span className="text-sm font-normal"><RowID id={node.id} /></span>
        </h2>
      </header>
      <div className="space-y-3 p-4">
        {node.level < 5 && <HealthLights bar={row} />}
        <CostHours bar={row} />
        <Facts bar={row} fields={node.level === 5 ? ALLOCATION : undefined} />
        {texts.length > 0 && (
          <details className="border-t border-gray-200 pt-2">
            <summary className="cursor-pointer text-sm text-blue-700">{texts.map(([label]) => label).join(', ')}</summary>
            {texts.map(([label, f]) => <div key={f} className="mt-2"><h3 className="text-sm font-semibold text-gray-900">{label}</h3><RichTextView value={row[f]} /></div>)}
          </details>
        )}
      </div>
    </article>
  )
}

const Body = ({ tree }) => {
  const work = useMemo(() => tree.filter(n => !isRiskIssueOrCr(n.row)), [tree])
  const present = [1, 2, 3, 4, 5].filter(l => work.some(n => n.level === l))
  const [levels, setLevels] = useState(() => (present.includes(2) ? [2] : present.slice(0, 1)))
  const [picked, setPicked] = useState({})
  const [name, setName] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const inLevels = useMemo(() => work.filter(n => levels.includes(n.level)), [work, levels])
  const shown = useMemo(() => {
    const find = name.trim().toLowerCase()
    return applyFilters(inLevels, FILTER_LIST, picked).filter(n => !find || `${n.row.tbName} ${n.id}`.toLowerCase().includes(find))
  }, [inLevels, picked, name])

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3 print:hidden">
        <SearchBox label="Name or ID" value={name} onChange={setName} />
        <FilterSelects filters={FILTER_LIST} nodes={inLevels} picked={picked} onPick={setPicked} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-gray-600 print:hidden">
        <LevelSwitches choices={present} levels={levels} onChange={setLevels} />{shown.length} card{shown.length === 1 ? '' : 's'}
      </div>
      <div className="max-w-5xl space-y-5">{shown.slice(0, limit).map(n => <BarCard key={`${n.group.id}/${n.id}`} node={n} />)}</div>
      {shown.length === 0 && <p className="text-sm text-gray-600">Nothing matches. Tick another level or change the filters.</p>}
      {shown.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)} className="mt-4 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 hover:bg-gray-100">Showing {limit} of {shown.length}. Show more</button>}
    </>
  )
}

export default function DetailCardsPage() {
  return <ReportPage href="/dashboard/reports/detail-cards" subtitle="Projects to start with. Tick a level for its cards. The icons beside an ID open its Metadata Dossier and, on a project, its Charter Brief." Body={Body} />
}
