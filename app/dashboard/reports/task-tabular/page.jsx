'use client'

import { useMemo, useState } from 'react'
import ColumnTable from '@/components/Dashboard/Tbrun/ColumnTable'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import { Select } from '@/components/Dashboard/Tbrun/filterParts'
import { isOverdue, isRiskIssueOrCr, productCode, toTime } from '@/lib/reports/reportRows'

/**
 * Task Tabular Report of tbrun, view only, with its two switches: Overdue (against the report date of each project,
 * where tbrun uses today) and Milestone Horizon. Risks, issues and change requests have their own reports.
 */

const SETS = ['defaultFields', 'scheduleStandard', 'agileStandard', 'ppmStandard', 'varianceColumnsStd', 'notesColumns', 'allColumns']
const FILTERS = ['portfolio', 'project', 'type', 'status', 'state', 'owner']
const byFinish = (a, b) => (toTime(a.row.tbFinish) ?? Infinity) - (toTime(b.row.tbFinish) ?? Infinity)
const byStart = (a, b) => (toTime(a.row.tbStart) ?? Infinity) - (toTime(b.row.tbStart) ?? Infinity)

const Body = ({ groups, tree }) => {
  const [show, setShow] = useState('all')
  const sets = useMemo(() => {
    const first = groups.every(g => productCode(g.product) === 'AB') ? 'agileStandard' : 'defaultFields'
    return [first, ...SETS.filter(s => s !== first)]
  }, [groups])
  const nodes = useMemo(() => {
    const work = tree.filter(n => n.level >= 3 && !isRiskIssueOrCr(n.row))
    if (show === 'overdue') return work.filter(isOverdue).sort(byFinish)
    if (show === 'milestones') return work.filter(n => n.row.tbType === 'Milestone').sort(byStart)
    return work
  }, [tree, show])
  return (
    <ColumnTable key={show} nodes={nodes} sets={sets} filters={FILTERS} levels={[3, 4]} levelChoices={show === 'all' ? [3, 4, 5] : []} csvName={`tasks_${show}`}
      empty={show === 'overdue' ? 'Nothing is overdue at the report date.' : 'No tasks match these filters.'}>
      <Select label="Show" value={show} onChange={setShow}>
        <option value="all">All tasks</option>
        <option value="overdue">Overdue</option>
        <option value="milestones">Milestone Horizon</option>
      </Select>
    </ColumnTable>
  )
}

export default function TaskTabularPage() {
  return <ReportPage href="/dashboard/reports/task-tabular" subtitle="Overdue is a task or milestone whose start or finish is before its project's report date with no actual date entered." Body={Body} />
}
