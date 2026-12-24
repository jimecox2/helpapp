// The reports of Timebars Cloud: one list for the dashboard menu, the All Reports page, the page titles and the
// licence areas (lib/license/dashboardAreas.js). Jim, 24 Dec 2026: a report has the same name in the menu and as the
// first line of its page, and the same name as in tbrun where it is the same report.
// Pure data. Tests: tests/dashboard-areas.mjs

const report = (name, slug, icon, description, features) => ({ name, href: `/dashboard/${slug}`, icon, description, features })

export const REPORT_MENUS = [
  {
    key: 'ppm', label: 'PPM', area: 'ppm', subtitle: 'Portfolio reports for selection, prioritization, balancing and go / no-go decisions',
    reports: [
      report('Projects by Portfolio', 'reports/projects-by-portfolio', 'FolderTree', 'Portfolios and their projects in one table, with a choice of PPM columns', ['PPM, charter and variance columns', 'Filter by phase, state or manager', 'Open to task level', 'CSV']),
      report('PPM Cards Report', 'reports/ppm-cards', 'LayoutGrid', 'A decision card per project: scores, system decision, selection and investment alignment', ['Strategic value and ability to execute', 'System decision', 'Selected or not', 'Decision notes']),
      report('Drilldown from Portfolio', 'reports/portfolio-drilldown', 'ListTree', 'Open a portfolio down to its allocations with dates, cost, hours and health at every level', ['Portfolio to allocation', 'Cost and hours', 'Open to any level', 'Health colours']),
      report('Portfolio Detail Report', 'reports/portfolio-detail', 'Scale', 'A card per portfolio with its status report and the PPM score cards', ['Health, cost and hours', 'Projects needing attention', 'Risks and resources', 'Eight balance score cards']),
      report('Portfolio Status and Balancing Report', 'reports/portfolio-status', 'ClipboardList', 'The full written status report of one portfolio, ready to print', ['Performance and benefits', 'Milestones and risks', 'Balance of the portfolio', 'Decisions required']),
      report('Prioritization Matrix', 'reports/prioritization', 'Target', 'Composite scoring to identify projects to continue, restructure, or terminate', ['Composite scoring', 'Kill / continue decisions', 'Ranked by severity', 'Variance integration']),
      report('Bubble Chart', 'reports/bubble-chart', 'CircleDot', 'Strategic value against ability to execute, with selection thresholds you can move', ['SV vs AE scoring', 'Cost-weighted bubbles', 'Selection algorithm', 'Quadrant analysis']),
      report('Financial Summary', 'reports/financial-summary', 'DollarSign', 'NPV, IRR, payback, ROM estimates and cost of the whole portfolio', ['NPV & IRR analysis', 'ROM estimates', 'Estimation class', 'Cost by category']),
      report('Strategic Alignment', 'reports/strategic-alignment', 'Grid3X3', 'Investment objective against category: where the portfolio spends its money', ['Objective/Category matrix', 'Investment heatmap', 'Strategy distribution', 'Initiative tracking']),
      report('What-If Scenarios', 'reports/what-if', 'SlidersHorizontal', 'Move the weights and thresholds to simulate portfolio decisions and their cost', ['Threshold simulation', 'Decision comparison', 'Health radar', 'AE component breakdown']),
    ],
  },
  {
    key: 'project', label: 'Project', subtitle: 'For every product: Agilebars, Timebars and Costbars',
    reports: [
      report('General Tabular View', 'reports/general-tabular', 'Table', 'Every bar from portfolio to allocation in one table, with a choice of column sets', ['Eleven column sets', 'Filters and level switches', 'Sort any column', 'CSV']),
      report('Detail Cards', 'reports/detail-cards', 'Layers', 'A card per bar: health, dates, cost, hours, status and notes', ['Seven health lights', 'Planned, forecast and actual', 'Status and escalation', 'Description and notes']),
      report('Baseline Variance', 'reports/baseline-variance', 'GitCompare', 'Dates, cost and hours against the approved baseline', ['Schedule variance', 'Cost and hours variance', 'Late or over in red', 'CSV']),
      report('Critical Path Analysis', 'reports/critical-path', 'Route', 'Longest path, project float and task float in work days, with schedule problems and stale data', ['Longest path', 'Total and free float', 'Schedule problems', 'Stale data']),
      report('Weekly Status', 'reports/weekly-status', 'CalendarCheck', "One project's week: progress, variance, overdue tasks, top risks and issues, and the next two weeks", ['Written summary, ready to copy', 'Health colours', 'Overdue tasks', "Project's own report date"]),
      report('Print WBS', 'reports/print-wbs', 'Network', 'The work breakdown structure of a portfolio or project as an outline to print', ['WBS numbers', 'Choose the depth', 'Dates, hours and cost', 'Print or save as PDF']),
      report('Risk Register', 'reports/risks', 'ShieldAlert', 'Every risk with probability, impact, score, response and owner', ['Probability & impact', 'Risk score', 'Mitigation plans', 'Escalation']),
      report('Issues Log', 'reports/issues', 'AlertOctagon', 'Every issue with impact, status, owner and escalation', ['Open issues', 'Impact', 'Mitigation status', 'Escalation']),
      report('Change Requests', 'reports/change-requests', 'FilePenLine', 'Every change request to scope, schedule or budget with its decision', ['Scope changes', 'Budget changes', 'Schedule changes', 'Approval tracking']),
    ],
  },
  {
    key: 'task', label: 'Task', subtitle: 'The work itself, for every product',
    reports: [
      report('Task Tabular Report', 'reports/task-tabular', 'ListChecks', 'Tasks and milestones by project, with Overdue and Milestone Horizon switches', ['Overdue at the report date', 'Milestone horizon', 'Choice of column sets', 'CSV']),
      report('Gantt Report', 'reports/gantt', 'GanttChart', 'The schedule on a time scale with progress, baseline, milestones and the report date', ['Weeks, months or quarters', 'Baseline under each bar', 'Report date line and predecessor links']),
      report('Facility Schedule', 'facilities', 'CalendarRange', 'Bars tagged "Facility Schedule" in Show In, on a time scale', ['Rooms, sites and equipment', 'Filter by tag and status', 'Time scale', 'All projects']),
    ],
  },
  {
    key: 'resource', label: 'Resource', area: 'resource', subtitle: 'For resource-loaded schedules from Timebars or Costbars',
    reports: [
      report('Supply and Demand Grids', 'reports/supply-demand', 'Gauge', 'Capacity of the resource pool against the allocated work, by project, resource or role, in FTE or hours', ['Weekly or monthly', 'Supply target, pool and demand', 'Over capacity in red', 'Stacked chart and CSV']),
      report('Shared Resource Pool', 'reports/resources', 'Users', 'Everyone in the resource pool with role, calendar, rate and availability', ['Roles and skills', 'Calendar and availability', 'Department and location', 'Team and manager']),
      report('Resource Cost Charts', 'visualizations/cost-charts', 'PieChart', 'Cost by project, role, location and department', ['Cost by project', 'Cost by role', 'Cost by location', 'Cost by department']),
    ],
  },
  {
    key: 'agile', label: 'Agile', subtitle: 'Sprint charts from Agilebars, and a burndown for the projects of every product',
    reports: [
      report('Burndown Charts', 'visualizations/burndown', 'Activity', 'Hours remaining per work day against the baseline, for a sprint, project or sub-project', ['Published sprint charts', 'Current forecast and baseline', 'Report date line', 'All products']),
    ],
  },
]

export const REPORTS = REPORT_MENUS.flatMap(m => m.reports)
export const hrefsOfArea = area => REPORT_MENUS.filter(m => m.area === area).flatMap(m => m.reports.map(r => r.href))
