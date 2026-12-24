'use client'

import { useMemo, useState } from 'react'
import ColumnTable from '@/components/Dashboard/Tbrun/ColumnTable'
import { Select } from '@/components/Dashboard/Tbrun/filterParts'
import { getRiskBand } from '@/lib/reports/riskScoring'
import { toNumber } from '@/lib/reports/reportRows'

// The Risk Register, Issues Log and Change Requests: one table each over the rows of that sub-type.

const SETS = ['randiColumns', 'notesColumns', 'defaultFields', 'allColumns']
const FILTERS = ['portfolio', 'project', 'status', 'state', 'owner']
const CLOSED = ['closed', 'rejected', 'resolved', 'cancelled']

const isOpen = ({ row }) => !CLOSED.includes(String(row.tbMDStatusRIC || row.tbMDStatus || '').trim().toLowerCase())
const isEscalated = ({ row }) => !['', 'na', 'n/a', 'none', 'not escalated', 'no escalation'].includes(String(row.tbMDEscalationLevel || '').trim().toLowerCase())
const score = node => toNumber(node.row.tbMDScore) || 0
const isHigh = node => ['high', 'extreme'].includes(getRiskBand(score(node)).key)

export default function RiskIssueTable({ tree, subType, plural, csvName }) {
  const [show, setShow] = useState('open')
  const all = useMemo(() => tree.filter(n => String(n.row.tbSubType || '').trim().toLowerCase() === subType).sort((a, b) => score(b) - score(a)), [tree, subType])
  const scored = subType !== 'change request'
  const parts = { open: ['Open', isOpen], ...(scored ? { high: ['High or extreme score', n => isOpen(n) && isHigh(n)] } : {}), escalated: ['Escalated', n => isOpen(n) && isEscalated(n)], all: ['All', () => true] }
  const nodes = useMemo(() => all.filter(parts[show][1]), [all, show]) // eslint-disable-line react-hooks/exhaustive-deps

  if (all.length === 0) return <p className="text-sm text-gray-600">No {plural} were published with this data. They are recorded in Agilebars, Timebars or Costbars.</p>
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-6 text-sm">
        {Object.entries(parts).map(([key, [label, test]]) => (
          <button key={key} type="button" aria-pressed={show === key} onClick={() => setShow(key)} className="flex flex-col text-left hover:underline">
            <b className="text-lg text-gray-900">{all.filter(test).length}</b><span className="text-xs text-gray-500">{label}</span>
          </button>
        ))}
      </div>
      <ColumnTable nodes={nodes} sets={SETS} filters={FILTERS} csvName={csvName} empty={`No ${plural} match these filters.`}>
        <Select label="Show" value={show} onChange={setShow}>{Object.entries(parts).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}</Select>
      </ColumnTable>
    </>
  )
}
