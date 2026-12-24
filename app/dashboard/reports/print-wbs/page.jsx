'use client'

import { useMemo, useState } from 'react'
import ReportPage, { PrintButton } from '@/components/Dashboard/Tbrun/ReportPage'
import { Select } from '@/components/Dashboard/Tbrun/filterParts'
import { RowID } from '@/app/dashboard/_components/RowReports'
import RichTextView, { hasRichText } from '@/components/Dashboard/Tbrun/RichTextView'
import { cellText, isRiskIssueOrCr } from '@/lib/reports/reportRows'
import { cn } from '@/lib/utils'

/** Print WBS of tbrun, view only: the outline of one portfolio or project. The descriptions make it a WBS dictionary. */

const COLUMNS = [['WBS'], ['Name'], ['ID'], ['Type'], ['Start'], ['Finish'], ['Work days', 1], ['Hours', 1], ['Cost', 1], ['% done', 1], ['Owner']]
const DEPTHS = { 2: 'Projects', 3: 'Sub-Projects', 4: 'Tasks', 5: 'Allocations' }

const Body = ({ tree }) => {
  const tops = useMemo(() => tree.filter(n => n.depth === 0 || n.level <= 2), [tree])
  const [picked, setPicked] = useState('')
  const [depth, setDepth] = useState('4')
  const [describe, setDescribe] = useState(false)
  const keyOf = n => `${n.group.id}/${n.id}`
  const top = tops.find(n => keyOf(n) === picked) || tops[0]

  const rows = useMemo(() => {
    const out = []
    // Numbered again from the picked bar; risks, issues and change requests are not work packages
    const walk = (node, wbs) => {
      if (node.level > Number(depth) && node !== top) return
      out.push({ node, wbs })
      node.children.filter(c => !isRiskIssueOrCr(c.row)).forEach((c, i) => walk(c, `${wbs}.${i + 1}`))
    }
    walk(top, '1')
    return out
  }, [top, depth])

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3 print:hidden">
        <Select label="Portfolio or project" value={keyOf(top)} onChange={setPicked}>
          {tops.map(n => <option key={keyOf(n)} value={keyOf(n)}>{'\u00a0'.repeat(n.depth * 3)}{n.row.tbName} ({n.id})</option>)}
        </Select>
        <Select label="Down to" value={depth} onChange={setDepth}>{Object.entries(DEPTHS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <label className="flex h-8 items-center gap-1.5 text-sm text-gray-800"><input type="checkbox" checked={describe} onChange={e => setDescribe(e.target.checked)} />Descriptions</label>
        <PrintButton />
      </div>
      <h2 className="mb-2 text-base font-semibold text-gray-900">{top.row.tbName}</h2>
      <div className="max-w-6xl overflow-x-auto rounded border border-gray-200 bg-white print:max-w-none print:overflow-visible print:border-0">
        <table className="w-full border-collapse text-[13px] text-gray-800 print:text-[11px]">
          <thead><tr>{COLUMNS.map(([label, right]) => <th key={label} className={cn('border-b border-gray-300 bg-gray-100 px-2 py-1.5 font-semibold text-gray-700', right ? 'text-right' : 'text-left')}>{label}</th>)}</tr></thead>
          <tbody>
            {rows.map(({ node, wbs }) => {
              const { row } = node
              return (
                <tr key={keyOf(node)} className={cn('break-inside-avoid border-b border-gray-100 align-top', node.level <= 2 && 'font-semibold')}>
                  <td className="whitespace-nowrap px-2 py-1 tabular-nums">{wbs}</td>
                  <td className="py-1 pr-2" style={{ paddingLeft: 8 + (wbs.split('.').length - 1) * 16 }}>
                    {row.tbType === 'Milestone' && '◆ '}{row.tbName}
                    {describe && hasRichText(row.tbMDDescription) && <div className="font-normal text-gray-600"><RichTextView value={row.tbMDDescription} /></div>}
                  </td>
                  <td className="px-2 py-1 font-normal"><RowID id={node.id} /></td>
                  <td className="whitespace-nowrap px-2 py-1 font-normal">{row.tbType}</td>
                  <td className="whitespace-nowrap px-2 py-1">{row.tbStart}</td>
                  <td className="whitespace-nowrap px-2 py-1">{row.tbFinish}</td>
                  {['tbDuration', 'tbWork', 'tbCost', 'tbPercentComplete'].map(f => <td key={f} className="px-2 py-1 text-right tabular-nums">{cellText(f, row[f])}{f === 'tbPercentComplete' && cellText(f, row[f]) && '%'}</td>)}
                  <td className="px-2 py-1 font-normal">{row.tbOwner}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default function PrintWbsPage() {
  return <ReportPage href="/dashboard/reports/print-wbs" Body={Body} />
}
