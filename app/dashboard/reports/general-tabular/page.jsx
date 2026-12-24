'use client'

import { useMemo } from 'react'
import ColumnTable from '@/components/Dashboard/Tbrun/ColumnTable'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'
import { productCode } from '@/lib/reports/reportRows'

/** General Tabular View of tbrun, view only. The first column set follows the product of the data. */

const SETS = ['defaultFields', 'scheduleStandard', 'scheduleAdvanced', 'ppmStandard', 'ppmAdvanced', 'notesColumns', 'varianceColumnsStd', 'randiColumns', 'investmentMetadata', 'projectCharter', 'allColumns']
const FIRST = { AB: 'agileStandard', TB: 'scheduleStandard', CB: 'ppmStandard' }
const FILTERS = ['portfolio', 'project', 'type', 'status', 'state', 'pm', 'owner']
const LEVELS = [1, 2, 3, 4, 5]

const Body = ({ groups, tree }) => {
  const sets = useMemo(() => {
    const products = [...new Set(groups.map(g => productCode(g.product)))]
    const first = (products.length === 1 && FIRST[products[0]]) || 'scheduleStandard'
    return [first, ...SETS.filter(s => s !== first)]
  }, [groups])
  return <ColumnTable nodes={tree} sets={sets} filters={FILTERS} levels={LEVELS} levelChoices={LEVELS} csvName="general_tabular_view" />
}

export default function GeneralTabularPage() {
  return <ReportPage href="/dashboard/reports/general-tabular" subtitle="Every bar from portfolio to allocation. The icons beside an ID open its Metadata Dossier and, on a project, its Charter Brief." Body={Body} />
}
