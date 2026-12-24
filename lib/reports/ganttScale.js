// The time scale of the Gantt Report. Pure functions. Tests: tests/report-rows.mjs
import { toTime } from './reportRows.js'

const DAY = 86400000
export const GANTT_SCALES = { weeks: { label: 'Weeks', px: 9 }, months: { label: 'Months', px: 3 }, quarters: { label: 'Quarters', px: 1.1 } }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** The dates a bar is drawn on; a milestone is its start date. */
export function barDates(row) {
  const start = toTime(row.tbStart) ?? toTime(row.tbFinish)
  const finish = row.tbType === 'Milestone' ? start : toTime(row.tbFinish) ?? start
  return start === null ? null : { start, finish: Math.max(start, finish) }
}

/** Whole days between two local midnights (summer time does not matter). */
export const dayIndex = (from, to) => Math.round((to - from) / DAY)

export const defaultScale = days => (days > 800 ? 'quarters' : days > 200 ? 'months' : 'weeks')

/** First and last day drawn: every bar, baseline and report date, from the first of a month to the end of one. */
export function ganttRange(nodes) {
  const times = nodes.flatMap(n => {
    const d = barDates(n.row)
    return [d?.start, d?.finish, toTime(n.row.blStart), toTime(n.row.blFinish)]
  }).filter(t => t !== null && t !== undefined)
  if (!times.length) return null
  const [a, b] = [new Date(times.reduce((x, y) => Math.min(x, y))), new Date(times.reduce((x, y) => Math.max(x, y)))]
  const from = new Date(a.getFullYear(), a.getMonth(), 1).getTime()
  const to = new Date(b.getFullYear(), b.getMonth() + 1, 1).getTime()
  return { from, to, days: dayIndex(from, to) }
}

/** The two rows of the heading: { day, days, label }. */
export function ganttTicks({ from, to }, scale) {
  const top = [], bottom = []
  const add = (list, start, end, label) => list.push({ day: dayIndex(from, start), days: dayIndex(start, end), label })
  for (let d = new Date(from); d.getTime() < to;) {
    const [y, m] = [d.getFullYear(), d.getMonth()]
    const next = new Date(y, m + 1, 1)
    if (scale === 'weeks') add(top, d.getTime(), next.getTime(), `${MONTHS[m]} ${y}`)
    else {
      const step = scale === 'months' ? 1 : 3
      if (m % step === 0 || d.getTime() === from) add(bottom, d.getTime(), Math.min(new Date(y, m - (m % step) + step, 1).getTime(), to), scale === 'months' ? MONTHS[m] : `Q${Math.floor(m / 3) + 1}`)
      if (m === 0 || d.getTime() === from) add(top, d.getTime(), Math.min(new Date(y + 1, 0, 1).getTime(), to), String(y))
    }
    d = next
  }
  if (scale === 'weeks') {
    const first = new Date(from)
    first.setDate(first.getDate() + ((8 - first.getDay()) % 7)) // Mondays
    for (let d = first; d.getTime() < to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) add(bottom, d.getTime(), new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7).getTime(), String(d.getDate()))
  }
  return { top, bottom }
}
