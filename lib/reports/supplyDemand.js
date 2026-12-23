// Supply and demand of the resource pool, the numbers of the tbrun Supply and Demand grids. The rules themselves are in
// resourceRules.js, a copy of the app's file, so both show the same (tests/report-supply-demand.mjs runs the app's code
// next to this one). This file only turns published rows into allocations and grid rows.
// Only different: the app shows 32 months, Cloud 24, and Cloud can also group by department and location.
// Pure functions. Tests: tests/report-supply-demand.mjs

import moment from 'moment'
import * as rules from './resourceRules.js'

export const { overload, summaryRows } = rules

const DATE = 'DD-MMM-YYYY'
export const PERIODS = { Monthly: 24, Weekly: 32 }

const num = v => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0)
const text = v => (v === null || v === undefined || v === 'na' ? '' : String(v).trim())

/** Periods from the one holding the report date: { key, label, start, end, days }. */
export const buildPeriods = (reportDate, timeframe) => rules.buildPeriods(reportDate, timeframe, PERIODS[timeframe])

/** One entry per Allocation row that has a resource, dates, work and a calendar. */
export function allocationsOf(groups) {
  return groups.flatMap(group => {
    const byId = new Map(group.rows.map(r => [String(r.tbID), r]))
    const projectOf = row => { let r = row; for (let i = 0; r && i < 8 && r.tbType !== 'Project'; i++) r = byId.get(String(r.tbSelfKey2)); return r }
    return group.rows
      .filter(r => r.tbType === 'Allocation' && r.tbStart && r.tbFinish && num(r.tbWork) && num(r.tbCalendar) > 0 && num(r.tbCalendar) <= 24)
      .map(r => {
        const project = projectOf(r)
        return {
          resID: text(r.tbResID), owner: text(r.tbOwner) || text(r.tbName), role: text(r.tbMDPrimaryRole) || 'No role',
          department: text(r.tbMDDepartment) || 'No department', location: text(r.tbMDLocation) || 'No location',
          projectID: project ? String(project.tbID) : '', project: project?.tbName || text(r.tbL2) || 'No project',
          reportDate: group.reportDate, work: num(r.tbWork), start: moment(r.tbStart, DATE), finish: moment(r.tbFinish, DATE),
        }
      })
      .filter(a => a.start.isValid() && a.finish.isValid())
  })
}

const GROUPS = {
  Project: { id: a => a.projectID || a.project, name: a => a.project },
  ResourceName: { id: a => a.resID, name: a => a.owner },
  Role: { id: a => a.role, name: a => a.role },
  Department: { id: a => a.department, name: a => a.department },
  Location: { id: a => a.location, name: a => a.location },
}

/** @returns {{ id, name, reportDate, values: number[] }[]} the rows of the grid, by name */
export function demandRows(allocations, { periods, unit, groupBy, resources }) {
  const calendars = new Map(resources.map(r => [String(r.tbResID), rules.calendarOf(r)]))
  const by = GROUPS[groupBy]
  const rows = new Map()
  for (const a of allocations) {
    const id = by.id(a)
    if (!rows.has(id)) rows.set(id, { id, name: by.name(a), reportDate: a.reportDate, values: periods.map(() => 0) })
    const row = rows.get(id)
    rules.demandOf(a, periods, unit, calendars.get(a.resID) || 8).forEach((v, i) => { row.values[i] += v })
  }
  return [...rows.values()].map(r => ({ ...r, values: r.values.map(rules.round2) })).sort((a, b) => a.name.localeCompare(b.name))
}

/** The grid as CSV, summary rows first. */
export function supplyDemandCsv(summary, rows, { periods, unit, groupBy }) {
  const cell = v => {
    const s = String(v ?? '')
    return `"${(typeof v === 'string' && /^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
  }
  const line = (id, name, values) => [id, name, ...values].map(cell).join(',')
  return [
    line('ID', `${groupBy === 'ResourceName' ? 'Resource' : groupBy} (${unit})`, periods.map(p => p.label)),
    line('', 'Supply Target', summary.target), line('', 'Supply Pool', summary.pool), line('', 'Variance (ST-SP)', summary.hiring),
    line('', 'Demand', summary.demand), line('', 'Variance (SP-D)', summary.capacity),
    ...rows.map(r => line(r.id, r.name, r.values)),
  ].join('\r\n')
}
