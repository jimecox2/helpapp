// lib/trend/dates.js — dates for Project trends. Pure: no imports.
// The app writes dates as "21-Sep-2026" (moment 'DD-MMM-YYYY'); older data and spreadsheets bring "21 Sep 2026",
// "21 September 2026" or "2026-09-21". Read by hand, never with new Date(text) (same reason as parseExpiresOn).
// Trend tables carry dates as 'YYYY-MM-DD' text, the form every BI tool reads as a date.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

const pad = (n) => String(n).padStart(2, '0')

function valid(y, m, d) {
  if (!(y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null
  const t = new Date(Date.UTC(y, m - 1, d))
  if (t.getUTCMonth() !== m - 1) return null // 31-Feb
  return `${y}-${pad(m)}-${pad(d)}`
}

/** '21-Sep-2026', '21 September 2026', 'Sep 21, 2026', '2026-09-21' (and ISO date-times) -> '2026-09-21'; else null. */
export function toIsoDate(value) {
  if (value === null || value === undefined) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10)
  const s = String(value).trim()
  if (!s) return null
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return valid(Number(m[1]), Number(m[2]), Number(m[3]))
  m = s.match(/^(\d{1,2})[\s-]*([A-Za-z]{3,})\.?[\s,-]*(\d{4})$/)
  if (m) {
    const mi = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase())
    return mi < 0 ? null : valid(Number(m[3]), mi + 1, Number(m[1]))
  }
  m = s.match(/^([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})$/)
  if (m) {
    const mi = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase())
    return mi < 0 ? null : valid(Number(m[3]), mi + 1, Number(m[2]))
  }
  return null
}

const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const DAY = 24 * 60 * 60 * 1000

/** Work days (Mon–Fri, no holidays) from `fromIso` to `toIso`: positive when `toIso` is later. 0 for the same day. */
export function workDaysBetween(fromIso, toIso) {
  if (!fromIso || !toIso) return null
  let a = utc(fromIso)
  const b = utc(toIso)
  const sign = b >= a ? 1 : -1
  let n = 0
  for (let t = a; sign > 0 ? t < b : t > b; t += sign * DAY) {
    const next = t + sign * DAY
    const wd = new Date(next).getUTCDay()
    if (wd !== 0 && wd !== 6) n += sign
  }
  return n
}

/** One dim_date row for a 'YYYY-MM-DD' date: week_ending is the Sunday that ends its week. */
export function dimDateRow(iso) {
  const t = utc(iso)
  const d = new Date(t)
  const wd = d.getUTCDay()
  const weekEnding = new Date(t + ((7 - wd) % 7) * DAY).toISOString().slice(0, 10)
  const month = d.getUTCMonth() + 1
  return {
    date: iso,
    week_ending: weekEnding,
    month,
    month_name: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
      'November', 'December'][month - 1],
    quarter: Math.ceil(month / 3),
    year: d.getUTCFullYear(),
  }
}
