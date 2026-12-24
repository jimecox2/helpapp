'use client'

import ColumnTable from '@/components/Dashboard/Tbrun/ColumnTable'
import ReportPage from '@/components/Dashboard/Tbrun/ReportPage'

/** Projects by Portfolio of tbrun, view only: portfolios and projects, the levels below on request. */

const SETS = ['ppmStandard', 'ppmAdvanced', 'defaultFields', 'notesColumns', 'varianceColumnsStd', 'randiColumns', 'investmentMetadata', 'projectCharter', 'allColumns']
const FILTERS = ['portfolio', 'phase', 'status', 'state', 'pm', 'owner']

const Body = ({ tree }) => <ColumnTable nodes={tree} sets={SETS} filters={FILTERS} levels={[1, 2]} levelChoices={[1, 2, 3, 4, 5]} csvName="projects_by_portfolio" />

export default function ProjectsByPortfolioPage() {
  return <ReportPage href="/dashboard/reports/projects-by-portfolio" subtitle="Portfolios and their projects. Tick a level to see what is under them." Body={Body} />
}
