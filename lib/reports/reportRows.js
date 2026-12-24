// Rows, tree and table rules shared by the view-only reports of Timebars Cloud (tabular views, cards, drilldown,
// WBS, Gantt). Pure functions, no network, no React. Tests: tests/report-rows.mjs
import { plainText } from './coreFormPrintRules.js'

const LEVELS = { Portfolio: 1, Program: 1, Project: 2, 'Sub-Project': 3, Task: 4, Milestone: 4, Allocation: 5 }
export const LEVEL_NAMES = { 1: 'Portfolios', 2: 'Projects', 3: 'Sub-Projects', 4: 'Tasks', 5: 'Allocations' }
export const levelOf = row => LEVELS[row?.tbType] || 4

const RIC = ['risk', 'issue', 'change request']
export const isRiskIssueOrCr = row => RIC.includes(String(row?.tbSubType || row?.tbType || '').trim().toLowerCase())

const clean = v => { const s = String(v ?? '').trim(); return ['na', 'null', 'undefined'].includes(s.toLowerCase()) ? '' : s }

/** The app stores some numbers as text with thousands separators ("10,518.80"). null = not a number. */
export function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const s = clean(value).replace(/,/g, '')
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null
}
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
/** Milliseconds of a date as the app writes it (24-Jan-2027), or an ISO date. null = no date. Local midnight. */
export function toTime(value) {
  const s = clean(value)
  const app = /^(\d{1,2})[- /]([A-Za-z]{3})[a-z]*[- /](\d{4})/.exec(s)
  if (app && MONTHS.includes(app[2].toLowerCase())) return new Date(Number(app[3]), MONTHS.indexOf(app[2].toLowerCase()), Number(app[1])).getTime()
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  return iso ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])).getTime() : null
}

const byOrder = (a, b) => {
  const [x, y] = [clean(a.row.tbHierarchyOrder), clean(b.row.tbHierarchyOrder)]
  if (x !== y && x && y) return x.localeCompare(y, undefined, { numeric: true })
  return 0 // no order published: keep the order of the data
}

/**
 * Every bar of every pubset in tree order (parents first), linked by tbSelfKey2. A bar whose parent is not in the
 * data stands at the top. `wbs` is the outline number under its top bar ("1.2.3").
 * @param {Object[]} groups - reportGroups() of lib/reports/reportCalendar.js
 * @returns {{ id, row, group, level, depth, wbs, parent, children, portfolio, project }[]}
 */
export function reportTree(groups) {
  const out = []
  let top = 0
  for (const group of groups) {
    const nodes = new Map(group.rows.map(row => [String(row.tbID), { id: String(row.tbID), row, group, level: levelOf(row), parent: null, children: [] }]))
    const roots = []
    for (const node of nodes.values()) {
      const parent = nodes.get(String(node.row.tbSelfKey2 ?? ''))
      if (parent && parent !== node) { node.parent = parent; parent.children.push(node) } else roots.push(node)
    }
    const seen = new Set()
    const walk = (node, depth, wbs, above) => {
      if (seen.has(node)) return
      seen.add(node)
      node.depth = depth
      node.wbs = wbs
      node.portfolio = node.level === 1 ? node : above.portfolio || null
      node.project = node.level === 2 ? node : above.project || null
      out.push(node)
      node.children.sort(byOrder).forEach((c, i) => walk(c, depth + 1, `${wbs}.${i + 1}`, node))
    }
    roots.sort(byOrder).forEach(r => walk(r, 0, String(++top), {}))
    // Bars that point at each other in a circle: shown at the top rather than lost
    for (const node of nodes.values()) if (!seen.has(node)) { node.parent = null; walk(node, 0, String(++top), {}) }
  }
  return out
}

/** Late against the report date of its own project (tbrun Task Tabular Report rule, which uses today). */
export function isOverdue(node) {
  const { row, group } = node
  if (!['Task', 'Milestone'].includes(row.tbType)) return false
  const date = toTime(group.reportDate)
  const before = v => toTime(v) !== null && date !== null && toTime(v) < date
  return (before(row.tbStart) && toTime(row.tbAStart) === null) || (before(row.tbFinish) && toTime(row.tbAFinish) === null)
}

// ---- table values ----------------------------------------------------------

const MONEY = /cost(?!id|type|barsscore|benefit)|budgetcost|payrate|presentvalue|economicvalue/i
const NUMBER = /^tbMDPriorityStrategic$|Score$|work|hours|duration|variance|percent|score|float|calendar/i

/** How a column is shown: date, money, number, health or text. */
export function kindOf(field) {
  if (/^(tb|bl)MDHealth./.test(field)) return 'health'
  if (/(Start|Finish)$/.test(field) || /(Date|TakenOn|Since)$/.test(field)) return 'date'
  if (field === 'tbMDCostBenefitAnalysis' || /(Commentary|ID|Type)$/.test(field)) return 'text'
  if (MONEY.test(field) && field !== 'tbMDHealthCost') return 'money'
  if (NUMBER.test(field)) return 'number'
  return 'text'
}

export const formatNumber = (n, digits = 1) => n.toLocaleString('en-US', { maximumFractionDigits: digits })
export const formatMoney = n => `${n < 0 ? '-' : ''}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`

/** The text of a cell; '' when there is nothing. Zero is shown, as in tbrun. */
export function cellText(field, value) {
  if (Array.isArray(value)) return value.join(', ')
  const text = clean(value)
  if (!text) return ''
  const n = toNumber(value)
  const kind = kindOf(field)
  if (n !== null && kind === 'money') return formatMoney(n)
  if (n !== null && kind === 'number') return formatNumber(n)
  if (/^[[{<]/.test(text)) {
    try { if (text.startsWith('[')) return JSON.parse(text).join(', ') } catch { /* plain text */ }
    return plainText(text)
  }
  return text
}

/** Empty cells last in both directions; dates and numbers by value, text by its words. */
export function compareCells(field, a, b, direction = 1) {
  const [x, y] = [cellText(field, a), cellText(field, b)]
  if (!x || !y) return x ? -1 : y ? 1 : 0
  const kind = kindOf(field)
  const value = kind === 'date' ? toTime : toNumber
  const [m, n] = [value(a), value(b)]
  if (m !== null && n !== null) return (m - n) * direction
  return x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' }) * direction
}

const csvCell = v => {
  const s = String(v ?? '')
  const safe = /^[=+\-@\t\r]/.test(s) && toNumber(s) === null ? `'${s}` : s // no formulas from project data in Excel
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}
/** @param {{ field, title }[]} columns; numbers are written without $ and separators */
export const tableCsv = (columns, rows) => [
  columns.map(c => csvCell(c.title)),
  ...rows.map(row => columns.map(({ field }) => {
    const n = ['money', 'number'].includes(kindOf(field)) ? toNumber(row[field]) : null
    return csvCell(n === null ? cellText(field, row[field]) : n)
  })),
].map(r => r.join(',')).join('\r\n')

/** The rows that pass every filter; `except` leaves one filter out, for the choices of that filter itself. */
export const applyFilters = (nodes, filters, picked, except) =>
  nodes.filter(node => filters.every(f => f.key === except || !picked[f.key] || f.value(node) === picked[f.key]))

export const productCode = product => ({ Agilebars: 'AB', Timebars: 'TB', Costbars: 'CB' })[product] || null

// ---- baseline variance -----------------------------------------------------

/** Red cells: a date variance below zero is later than the baseline; the other variances are over when above zero. */
export const isBadVariance = (field, value) => {
  const n = toNumber(value)
  if (n === null || !/^bl\w+Variance$/.test(field)) return false
  return /^bl(Start|Finish)Variance$/.test(field) ? n < 0 : n > 0
}
export const hasBaseline = row => toTime(row.blStart) !== null || toTime(row.blFinish) !== null
