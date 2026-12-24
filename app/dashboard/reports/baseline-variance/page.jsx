'use client'

import { useMemo, useState } from 'react'
import ColumnTable from '@/components/Dashboard/Tbrun/ColumnTable'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import { Select } from '@/components/Dashboard/Tbrun/filterParts'
import { hasBaseline, isBadVariance } from '@/lib/reports/reportRows'

/** Baseline Variance of tbrun, view only. The variances are the ones the app published. */

const SETS = ['varianceColumnsStd', 'varianceColumnsAdv']
const FILTERS = ['portfolio', 'project', 'type', 'status', 'owner']
const bad = field => ({ row }) => isBadVariance(field, row[field])
const SHOW = {
  baselined: ['With a baseline', ({ row }) => hasBaseline(row)],
  start: ['Starts late', bad('blStartVariance')],
  finish: ['Finishes late', bad('blFinishVariance')],
  duration: ['Takes longer', bad('blDurationVariance')],
  work: ['Over in hours', bad('blWorkVariance')],
  cost: ['Over in cost', bad('blCostVariance')],
  missing: ['Without a baseline', ({ row }) => !hasBaseline(row)],
  all: ['Everything', () => true],
}

const Body = ({ tree }) => {
  const [show, setShow] = useState('baselined')
  const nodes = useMemo(() => tree.filter(SHOW[show][1]), [tree, show])
  return (
    <ColumnTable nodes={nodes} sets={SETS} filters={FILTERS} levels={[1, 2, 3, 4]} levelChoices={[1, 2, 3, 4, 5]} csvName="baseline_variance"
      empty={show === 'baselined' ? 'No baseline was published with this data. Take a baseline in the app and publish again.' : 'Nothing matches these filters.'}>
      <Select label="Show" value={show} onChange={setShow}>
        {Object.entries(SHOW).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
      </Select>
    </ColumnTable>
  )
}

export default function BaselineVariancePage() {
  return <ReportPage href="/dashboard/reports/baseline-variance" subtitle="Forecast against the baseline. Start and finish variances are work days: a minus is later than the baseline. Red is late or over." Body={Body} />
}
