// The burndown charts of the dashboard: which bars can be burned down, and the series of one chart.
//
// Two origins (Jim, 23 Dec 2026: same rules as tbrun, tbrunp scripts/tbkanbanBurndown.js):
// - a chart the user ran in the app and published (tbcharts): shown exactly as it was, one per report date
// - no published chart: the Current Forecast is worked out from the published task bars, and the Planned
//   (Baseline) from the tasks' own baseline (bl*), both with the tbrun rules (burndownCalcs.js)
// Pure functions. Tests: tests/report-burndown.mjs

import { buildBurndownSeries, tasksToBurnDown } from '@/lib/reports/burndownCalcs'

const list = v => (Array.isArray(v) ? v : [])
const has = v => v !== null && v !== undefined && !['', 'na', 'null', 'Invalid date'].includes(String(v).trim())

// Every task under the bar, at any depth: a Costbars or Timebars Project has its tasks under Sub-Projects.
const tasksUnder = (bar, rows) => tasksToBurnDown({ ...bar, tbType: 'Sub-Project' }, rows)

/**
 * The bars that can be burned down: each Project, and in Timebars / Costbars each Sub-Project with tasks.
 * @param {Object[]} groups - from reportGroups()
 */
export function burndownBars(groups) {
  return groups.flatMap(group => {
    const byId = new Map(group.rows.map(r => [String(r.tbID), r]))
    return group.rows
      .filter(r => r.tbType === 'Project' || r.tbType === 'Sub-Project')
      .map(bar => {
        const own = has(bar.tbMDSprintName) && bar.tbMDSprintName !== bar.tbName ? `${bar.tbMDSprintName} (${bar.tbName})` : bar.tbName || String(bar.tbID)
        const parent = bar.tbType === 'Sub-Project' ? byId.get(String(bar.tbSelfKey2)) : null
        return { tbID: String(bar.tbID), tbName: parent ? `${parent.tbName} > ${own}` : own, bar, group, tasks: tasksUnder(bar, group.rows) }
      })
      .filter(b => b.tasks.length > 0)
  }).sort((a, b) => a.tbName.localeCompare(b.tbName))
}

// Demo rows hold text instead of lists; they are not charts.
const isChart = c => Array.isArray(c?.tbChartLabels) && Array.isArray(c.tbChartDataset2)

/**
 * The published charts of one bar, newest report date first. A combined source keeps the pubset id with each
 * chart (tbChartPubsetId); an older one does not, so a chart is only used when just one pubset can own it.
 */
export function publishedCharts(tbcharts, entry, groups) {
  const prefix = entry.group.id && entry.tbID.startsWith(`${entry.group.id}-`) ? `${entry.group.id}-` : ''
  const ownId = entry.tbID.slice(prefix.length)
  const owners = prefix ? groups.filter(g => g.rows.some(r => String(r.tbID) === `${g.id}-${ownId}`)).length : 1
  return list(tbcharts)
    .filter(c => isChart(c) && String(c.tbChartTbId) === ownId
      && (!prefix || (c.tbChartPubsetId != null ? String(c.tbChartPubsetId) === entry.group.id : owners === 1)))
    .sort((a, b) => String(b.reportDate).localeCompare(String(a.reportDate)))
}

const toPoints = (labels, planned, forecast) => labels.map((label, i) => ({ label, planned: planned?.[i] ?? null, forecast: forecast?.[i] ?? null }))

/** @returns {{ points, hasPlanned: boolean, outside: Object[] }} a chart as published */
export function seriesOfChart(chart) {
  return {
    points: toPoints(chart.tbChartLabels, chart.tbChartDataset1, chart.tbChartDataset2),
    hasPlanned: list(chart.tbChartDataset1).some(v => v !== null && v !== undefined),
    outside: [],
  }
}

/** The same, worked out from the published bars. null when the bar has no usable dates or no work. */
export function seriesOfBars({ bar, tasks, group }) {
  const options = { projectStart: bar.tbStart, projectFinish: bar.tbFinish, holidays: group.holidays }
  const forecast = buildBurndownSeries(tasks, options)
  if (!forecast.labels.length || !forecast.totalHours) return null
  const baselined = tasks.filter(t => has(t.blStart) && has(t.blFinish))
  // On the forecast's axis, like the app: work baselined outside it counts on the first or last day
  const planned = baselined.length
    ? buildBurndownSeries(baselined.map(t => ({ ...t, tbStart: t.blStart, tbFinish: t.blFinish, tbWork: t.blWork })), options)
    : null
  return {
    points: toPoints(forecast.labels, planned?.remaining, forecast.remaining),
    hasPlanned: !!planned?.totalHours,
    outside: forecast.outside,
  }
}

/** The label the Report Date line stands on: the date itself, else the last one before it (same as the app). */
export function reportDateLabel(isoDate, points) {
  return points.map(p => p.label).filter(l => l <= isoDate).at(-1) ?? null
}
