// Copy of tbrunp scripts/reports/resourceRules.js
// Supply and demand of the resource pool: one set of rules for the grids (tbResourceUsageCalcs.js, tbResourceGridsMain.js),
// Generate Supply (tbResourceSupply.js) and Timebars Cloud. helpapp lib/reports/resourceRules.js is a copy: change both.
//
// - Supply Target: the Generic resources, quantity x calendar x work days.
// - Supply Pool: the Human resources, calendar x (work days in their start-finish window - days off).
// - Demand: an allocation's hours spread evenly over its work days, rounded per allocation and period.
// - FTE: hours / (that resource's calendar x the work days of the whole period, month or week).
// Weekends are left out, holidays are not. Pure functions. Tests: tests/resourceRules.test.mjs
import moment from 'moment'

const num = v => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0)
const text = v => (v === null || v === undefined || v === 'na' ? '' : String(v).trim())
export const round2 = n => Math.round(n * 100) / 100

export const calendarOf = resource => {
  const hours = num(resource?.tbResResourceCalendar)
  return hours > 0 && hours <= 24 ? hours : 8
}
export const isHuman = r => r.tbResLabourType === 'Human'
export const isGeneric = r => r.tbResLabourType === 'Generic' && num(r.tbResQuantity) > 0

export function workDays(start, end) {
  let n = 0
  for (const d = start.clone(); d.isSameOrBefore(end, 'day'); d.add(1, 'day')) if (d.day() !== 0 && d.day() !== 6) n++
  return n
}

// 16-Dec-2026, 1/Sep/25, 9/1/25 (month first, as Excel writes it) and 2026-12-16; a Date or moment as it is
const DATES = ['D-MMM-YYYY', 'D-MMM-YY', 'D/MMM/YYYY', 'D/MMM/YY', 'M/D/YYYY', 'M/D/YY']
  .flatMap(f => [f, f.replace('D', 'DD').replace(/^M\//, 'MM/')]).concat('M/DD/YYYY', 'M/DD/YY', 'MM/D/YYYY', 'MM/D/YY', 'YYYY-MM-DD', moment.ISO_8601)
/** A date in any of the formats the app holds, or null. */
export function dateOf(value) {
  const d = value instanceof Date || moment.isMoment(value) ? moment(value) : moment(text(value), DATES, true)
  return d.isValid() ? d : null
}

/** Periods from the one holding the report date: { key, label, start, end, days }. */
export function buildPeriods(reportDate, timeframe, count) {
  const monthly = timeframe === 'Monthly'
  const first = (dateOf(reportDate) || moment()).startOf(monthly ? 'month' : 'isoWeek')
  return Array.from({ length: count }, (_, i) => {
    const start = first.clone().add(i, monthly ? 'months' : 'weeks')
    const end = monthly ? start.clone().endOf('month') : start.clone().add(4, 'days')
    return { key: start.format('YYYY-MM-DD'), label: start.format(monthly ? 'MMM YYYY' : 'D MMM YY'), start, end, days: workDays(start, end) }
  })
}

/** Hours as FTE of a period. */
export const fteOf = (hours, calendar, period) => (period.days ? hours / (calendar * period.days) : 0)

/** Demand of one allocation { work, start, finish } per period, in Hours or FTE. */
export function demandOf(alloc, periods, unit, calendar) {
  const total = workDays(alloc.start, alloc.finish)
  if (!total) return periods.map(() => 0)
  return periods.map(p => {
    const from = moment.max(p.start, alloc.start)
    const to = moment.min(p.end, alloc.finish)
    if (from.isAfter(to, 'day')) return 0
    const hours = Math.round(alloc.work / total * workDays(from, to))
    return unit === 'Hours' ? hours : fteOf(hours, calendar, p)
  })
}

// "10Oct25-5, 21Jun27-3": days off in the week ending that day; one entry holds one week, so more than 7 is ignored
function readDaysOff(value) {
  return text(value).split(',').map(e => e.trim()).filter(Boolean).map(entry => {
    const m = /^(\d{1,2})([A-Za-z]{3})(\d{2})-(\d+)$/.exec(entry)
    const weekEnding = m && dateOf(`${m[1]}-${m[2]}-${m[3]}`)
    if (!weekEnding) return { problem: `Invalid vacation entry '${entry}'` }
    return Number(m[4]) > 7 ? { problem: `Vacation entry '${entry}' has ${m[4]} days (max 7 allowed)` } : { weekEnding, days: Number(m[4]) }
  })
}
/** The entries of a days off field that do not count, in words. */
export const daysOffProblems = value => readDaysOff(value).flatMap(o => o.problem || [])

/** What one Human resource can do per period, in Hours or FTE. */
export function poolSupply(resource, periods, unit) {
  const from = dateOf(resource.tbResStart)
  const to = dateOf(resource.tbResFinish)
  const off = readDaysOff(resource.tbResDaysNotAvailableByMonth).filter(o => !o.problem)
  return periods.map(p => {
    const start = from && from.isAfter(p.start) ? from : p.start
    const end = to && to.isBefore(p.end) ? to : p.end
    // Days off carry the date their week ends, often a Saturday or Sunday. A month ends on its last day.
    const lastDay = p.end.diff(p.start, 'days') < 7 ? p.end.clone().endOf('isoWeek') : p.end
    const away = off.filter(o => o.weekEnding.isBetween(p.start, lastDay, 'day', '[]')).reduce((t, o) => t + o.days, 0)
    const available = Math.max(0, workDays(start, end) - away)
    return unit === 'Hours' ? calendarOf(resource) * available : round2(p.days ? available / p.days : 0)
  })
}

/** Lists of the same length added up, position by position. */
export const sumLists = (lists, length) => Array.from({ length }, (_, i) => round2(lists.reduce((t, l) => t + l[i], 0)))

/** The five rows on top of the grid. `rows` are the demand rows ({ values }). */
export function summaryRows(rows, { periods, unit, resources }) {
  const n = periods.length
  const target = sumLists(resources.filter(isGeneric).map(r => periods.map(p => num(r.tbResQuantity) * (unit === 'Hours' ? calendarOf(r) * p.days : 1))), n)
  const pool = sumLists(resources.filter(isHuman).map(r => poolSupply(r, periods, unit)), n)
  const demand = sumLists(rows.map(r => r.values), n)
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
