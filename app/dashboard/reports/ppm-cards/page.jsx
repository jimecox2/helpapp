'use client'

import { useMemo, useState } from 'react'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import { CostHours, Facts, HealthLights } from '@/components/Dashboard/Tbrun/BarParts'
import { FILTERS, FilterSelects, Select } from '@/components/Dashboard/Tbrun/filterParts'
import RichTextView, { hasRichText } from '@/components/Dashboard/Tbrun/RichTextView'
import { RowID } from '@/app/dashboard/_components/RowReports'
import { executeScore, finalScore, shortMoney, strategicScore } from '@/lib/reports/portfolioScorecards'
import { applyFilters, cellText, toNumber } from '@/lib/reports/reportRows'

/** PPM Cards Report of tbrun, view only: the selection decision of every project with what it rests on. */

const decision = { key: 'decision', label: 'System decision', value: n => cellText('tbMDDecisionStrategic', n.row.tbMDDecisionStrategic) }
const selected = { key: 'selected', label: 'Selected', value: n => cellText('tbMDYesNoSelector', n.row.tbMDYesNoSelector) }
const FILTER_LIST = [FILTERS.pubset, FILTERS.portfolio, decision, selected, FILTERS.phase, FILTERS.state]
const SORTS = {
  final: ['Final score', (a, b) => finalScore(b.row) - finalScore(a.row)],
  strategic: ['Strategic value', (a, b) => strategicScore(b.row) - strategicScore(a.row)],
  execute: ['Ability to execute', (a, b) => executeScore(b.row) - executeScore(a.row)],
  cost: ['Forecast cost', (a, b) => (toNumber(b.row.tbCost) || 0) - (toNumber(a.row.tbCost) || 0)],
  tree: ['Hierarchy', () => 0],
}
const ALIGNMENT = [['Objective', 'tbMDInvestmentObjective'], ['Strategy', 'tbMDInvestmentStrategy'], ['Category', 'tbMDInvestmentCategory'], ['Initiative', 'tbMDInvestmentInitiative'], ['Business advisor', 'tbMDBusinessAdvisor']]
const STATUS = [['Project manager', 'tbMDPM'], ['Status', 'tbMDStatus'], ['State', 'tbMDState'], ['Phase', 'tbMDPhase'], ['Priority', 'tbMDPriority'], ['Budget', 'tbBudgetCost']]
const TEXTS = [['Initiative description', 'tbMDDescription'], ['Executive summary', 'tbMDExecutiveSummary'], ['System decision notes', 'tbMDDecisionNotes'], ['Management notes', 'tbMDNotesProject']]

const Score = ({ label, value, strong }) => (
  <div className="flex flex-col"><span className="text-xs text-gray-500">{label}</span><b className={strong ? 'text-xl text-[#013cbb]' : 'text-xl text-gray-900'}>{value ? value.toFixed(1) : 'Not set'}</b></div>
)

const PpmCard = ({ node }) => {
  const { row } = node
  const chosen = selected.value(node)
  const texts = TEXTS.filter(([, f]) => hasRichText(row[f]))
  return (
    <article className="overflow-hidden rounded-md border border-gray-300 bg-white shadow-sm">
      <header className="border-b border-gray-200 bg-[#e8f5ea] px-4 py-2.5">
        {node.portfolio && <p className="text-xs text-gray-600">{node.portfolio.row.tbName}</p>}
        <h2 className="flex flex-wrap items-center gap-x-3 text-base font-semibold text-gray-900">{row.tbName}<span className="text-sm font-normal"><RowID id={node.id} /></span></h2>
      </header>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3 rounded border border-gray-200 bg-gray-50 px-4 py-3">
          <Score label="Strategic value (60 %)" value={strategicScore(row)} />
          <Score label="Ability to execute (40 %)" value={executeScore(row)} />
          <Score label="Final score" value={finalScore(row)} strong />
          <div className="flex flex-col"><span className="text-xs text-gray-500">System decision</span><b className="text-gray-900">{decision.value(node) || 'Not analysed'}</b></div>
          <div className="flex flex-col"><span className="text-xs text-gray-500">Selected by management</span><b className="text-gray-900">{chosen || 'Not decided'}</b></div>
        </div>
        <Facts bar={row} fields={ALIGNMENT} />
        <HealthLights bar={row} />
        <CostHours bar={row} />
        <Facts bar={row} fields={STATUS} />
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
  const projects = useMemo(() => tree.filter(n => n.row.tbType === 'Project'), [tree])
  const [picked, setPicked] = useState({})
  const [sort, setSort] = useState('final')
  const shown = useMemo(() => [...applyFilters(projects, FILTER_LIST, picked)].sort(SORTS[sort][1]), [projects, picked, sort])
  const chosen = shown.filter(n => /^y/i.test(selected.value(n)))
  const cost = list => shortMoney(list.reduce((sum, n) => sum + (toNumber(n.row.tbCost) || 0), 0))

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3 print:hidden">
        <Select label="Sort by" value={sort} onChange={setSort}>{Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</Select>
        <FilterSelects filters={FILTER_LIST} nodes={projects} picked={picked} onPick={setPicked} />
      </div>
      <p className="mb-4 text-sm text-gray-800">{shown.length} project{shown.length === 1 ? '' : 's'}, forecast {cost(shown)}. Selected: {chosen.length}, forecast {cost(chosen)}.</p>
      <div className="max-w-5xl space-y-5">{shown.map(n => <PpmCard key={`${n.group.id}/${n.id}`} node={n} />)}</div>
      {shown.length === 0 && <p className="text-sm text-gray-600">{projects.length ? 'Nothing matches these filters.' : 'No projects in this data.'}</p>}
    </>
  )
}

export default function PpmCardsPage() {
  return <ReportPage href="/dashboard/reports/ppm-cards" subtitle="The scores and the system decision come from Prioritize and Analyze in Costbars. The final score is 60 % strategic value and 40 % ability to execute." Body={Body} />
}
