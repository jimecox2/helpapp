// Supply and demand of the resource pool, the rules of the tbrun Supply and Demand grids
// (tbrunp scripts/tbResourceSupply.js, tbResourceUsageCalcs.js, tbResourceGridsMain.js).
//
// - Supply Target: the Generic resources, quantity x calendar x work days.
// - Supply Pool: the Human resources, calendar x (work days in their start-finish window - days off). Always worked
//   out here, as if Generate Supply had just been pressed in the app.
// - Demand: the Allocations' hours spread evenly over their work days, rounded per allocation and period.
// Monthly numbers equal the app's, except that FTE uses each person's own calendar (the app uses the calendar of the
// first allocation for a whole project or role). Weekly differs on purpose: FTE divides by a week's hours (the app divides by a
// day's), and the pool is worked out per week (the app spreads months over weeks and counts some twice).
// Weekends are left out; holidays are not (same as the app).
// Pure functions. Tests: tests/report-supply-demand.mjs

import moment from 'moment'

const DATE = 'DD-MMM-YYYY'
export const PERIODS = { Monthly: 24, Weekly: 32 }

const num = v => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0)
const calendarOf = r => num(r?.tbResResourceCalendar) || 8
const text = v => (v === null || v === undefined || v === 'na' ? '' : String(v).trim())

export function workDays(start, end) {
  let n = 0
  for (const d = start.clone(); d.isSameOrBefore(end, 'day'); d.add(1, 'day')) if (d.day() !== 0 && d.day() !== 6) n++
  return n
}

/** Periods from the one holding the report date: { key, label, start, end, days }. */
export function buildPeriods(reportDate, timeframe) {
  const monthly = timeframe === 'Monthly'
  const first = moment(reportDate, [DATE, moment.ISO_8601]).startOf(monthly ? 'month' : 'isoWeek')
  return Array.from({ length: PERIODS[timeframe] }, (_, i) => {
    const start = first.clone().add(i, monthly ? 'months' : 'weeks')
    const end = monthly ? start.clone().endOf('month') : start.clone().add(4, 'days')
    return { key: start.format('YYYY-MM-DD'), label: start.format(monthly ? 'MMM YYYY' : 'D MMM YY'), start, end, days: workDays(start, end) }
  })
}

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

/** Demand of one allocation per period, in Hours or FTE. */
function spread(alloc, periods, unit, calendar, timeframe) {
  const total = workDays(alloc.start, alloc.finish)
  if (!total) return periods.map(() => 0)
  return periods.map(p => {
    const from = moment.max(p.start, alloc.start)
    const to = moment.min(p.end, alloc.finish)
    if (from.isAfter(to, 'day')) return 0
    const days = workDays(from, to)
    const hours = Math.round(alloc.work / total * days)
    if (unit === 'Hours') return hours
    // The app's monthly FTE: against the days this allocation runs in the month, not the whole month
    return days ? hours / (calendar * (timeframe === 'Monthly' ? days : p.days)) : 0
  })
}

const GROUPS = {
  Project: { id: a => a.projectID || a.project, name: a => a.project },
  ResourceName: { id: a => a.resID, name: a => a.owner },
  Role: { id: a => a.role, name: a => a.role },
  Department: { id: a => a.department, name: a => a.department },
  Location: { id: a => a.location, name: a => a.location },
}

const round2 = n => Math.round(n * 100) / 100

/** @returns {{ id, name, reportDate, values: number[] }[]} the rows of the grid, by name */
export function demandRows(allocations, { periods, unit, timeframe, groupBy, resources }) {
  const calendars = new Map(resources.map(r => [String(r.tbResID), calendarOf(r)]))
  const by = GROUPS[groupBy]
  const rows = new Map()
  for (const a of allocations) {
    const id = by.id(a)
    if (!rows.has(id)) rows.set(id, { id, name: by.name(a), reportDate: a.reportDate, values: periods.map(() => 0) })
    const row = rows.get(id)
    spread(a, periods, unit, calendars.get(a.resID) || 8, timeframe).forEach((v, i) => { row.values[i] += v })
  }
  return [...rows.values()].map(r => ({ ...r, values: r.values.map(round2) })).sort((a, b) => a.name.localeCompare(b.name))
}

// The app reads only "1/Sep/25" for a resource's start and finish; another format means no limit.
function windowDate(value) {
  const m = /^(\d{1,2})\/([A-Za-z]{3})\/(\d{2}|\d{4})$/.exec(text(value))
  const d = m && moment(`${m[1]}-${m[2]}-${m[3].length === 2 ? `20${m[3]}` : m[3]}`, 'D-MMM-YYYY')
  return d && d.isValid() ? d : null
}

// "10Oct25-5, 21Jun27-3": days off in the week ending that day. More than 7 is ignored, as in the app.
function daysOff(value) {
  return text(value).split(',').flatMap(entry => {
    const m = /^(\d{1,2})([A-Za-z]{3})(\d{2})-(\d+)$/.exec(entry.trim())
    return m && Number(m[4]) <= 7 ? [{ weekEnding: moment(`${m[1]}-${m[2]}-20${m[3]}`, 'D-MMM-YYYY'), days: Number(m[4]) }] : []
  })
}

function poolSupply(resource, periods, unit, timeframe) {
  const from = windowDate(resource.tbResStart)
  const to = windowDate(resource.tbResFinish)
  const off = daysOff(resource.tbResDaysNotAvailableByMonth)
  return periods.map(p => {
    const start = from && from.isAfter(p.start) ? from : p.start
    const end = to && to.isBefore(p.end) ? to : p.end
    // Days off carry the date their week ends, often a Saturday or Sunday
    const lastDay = timeframe === 'Weekly' ? p.end.clone().endOf('isoWeek') : p.end
    const away = off.filter(o => o.weekEnding.isBetween(p.start, lastDay, 'day', '[]')).reduce((t, o) => t + o.days, 0)
    const available = Math.max(0, workDays(start, end) - away)
    return unit === 'Hours' ? calendarOf(resource) * available : round2(p.days ? available / p.days : 0)
  })
}

const sum = (lists, length) => Array.from({ length }, (_, i) => round2(lists.reduce((t, l) => t + l[i], 0)))

export const isHuman = r => r.tbResLabourType === 'Human'
export const isGeneric = r => r.tbResLabourType === 'Generic' && num(r.tbResQuantity) > 0

/** The five rows on top of the grid. */
export function summaryRows(rows, { periods, unit, timeframe, resources }) {
  const n = periods.length
  const target = sum(resources.filter(isGeneric).map(r => periods.map(p => num(r.tbResQuantity) * (unit === 'Hours' ? calendarOf(r) * p.days : 1))), n)
  const pool = sum(resources.filter(isHuman).map(r => poolSupply(r, periods, unit, timeframe)), n)
  const demand = sum(rows.map(r => r.values), n)
  return { target, pool, hiring: target.map((v, i) => round2(v - pool[i])), demand, capacity: pool.map((v, i) => round2(v - demand[i])) }
}

/** Is this cell over what the resource or the role can do? 'missing' = the role has no single Generic resource. */
export function overload(row, i, { periods, unit, groupBy, resources }) {
  let quantity = 1
  let resource
  if (groupBy === 'ResourceName') resource = resources.find(r => isHuman(r) && String(r.tbResID) === row.id)
  else if (groupBy === 'Role') {
    const generic = resources.filter(r => isGeneric(r) && r.tbResPrimaryRole === row.id)
    if (generic.length !== 1) return 'missing'
    resource = generic[0]
    quantity = num(resource.tbResQuantity)
  }
  if (!resource) return ''
  const capacity = unit === 'FTE' ? quantity : quantity * calendarOf(resource) * periods[i].days
  return row.values[i] > capacity ? 'over' : ''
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
