import { predecessorsOf, predecessorText } from '@/lib/reports/tbPredecessors'

// Which report date and holidays a project is measured with, for the reports built on the tbrun engines.
//
// Rules (Jim, 23 Dec 2026):
// - Every project keeps its own report (status) date: the one of the pubset it was published in. A source that
//   combines pubsets has several, so the reports show the date per project and never one date for all.
// - The dates and holidays are in the pubset's tbadminpanel. A connected pubset is read directly; a source
//   keeps them per pubset in its catalogue (tbdocuments), saved with the data they belong to.
// - A source saved before 23 Dec 2026 has no dates: the day it was saved is used, and the page says so.
// Pure functions, no network. Tests: tests/report-calendar.mjs

const list = v => (Array.isArray(v) ? v : [])

/** @returns {{ reportDate: string|null, holidays: string[] }} from a published tbadminpanel */
export function calendarFromAdminPanel(tbadminpanel) {
  const rows = list(tbadminpanel)
  const settings = rows.find(r => String(r?.apID) === '1' && r?.apStatusDate) || rows.find(r => r?.apStatusDate)
  return {
    reportDate: settings?.apStatusDate || null,
    holidays: rows.filter(r => r?.ap_name === 'Standard Holidays' && r.ap_HolidayDate).map(r => r.ap_HolidayDate),
  }
}

// When pubsets are combined every tbID gets the pubset's id in front ("25-A01"), but tbPredecessor does not.
function withPredecessorPrefix(rows, prefix) {
  const ids = new Set(rows.map(r => String(r.tbID)))
  return rows.map(r => {
    const preds = predecessorsOf(r.tbPredecessor)
    const fixed = preds.map(p => (!ids.has(p) && ids.has(prefix + p) ? prefix + p : p))
    return fixed.some((p, i) => p !== preds[i]) ? { ...r, tbPredecessor: predecessorText(fixed) } : r
  })
}

/**
 * The dashboard data split by pubset, each with its own report date and holidays.
 * @param {Object} source - from resolveDashboardData: a connected pubset or a dashboard source
 * @returns {{ id: string, name: string, product: string|null, reportDate: string|null, assumed: boolean, holidays: string[], rows: Object[] }[]}
 *   assumed = the report date is not known, reportDate is the day the source was saved
 */
export function reportGroups(source) {
  const rows = list(source?.tbmdjoined)
  if (!rows.length) return []
  const savedOn = source.published_date || source.updatedAt || source.createdAt || null
  const group = (id, name, product, calendar, groupRows) => ({
    id, name, product: product || null, reportDate: calendar.reportDate || savedOn, assumed: !calendar.reportDate,
    holidays: list(calendar.holidays), rows: groupRows,
  })

  if (source.isConnectedPubset) {
    return [group(String(source.id), source.pubsetName || source.name, source.source_product,
      { reportDate: source.report_date, holidays: source.holidays }, rows)]
  }

  const left = new Set(rows)
  const groups = []
  for (const p of list(source.tbdocuments)) {
    const prefix = `${p?.id}-`
    const mine = rows.filter(r => left.has(r) && String(r.tbID).startsWith(prefix))
    if (!mine.length) continue
    mine.forEach(r => left.delete(r))
    groups.push(group(String(p.id), p.name || `Pubset ${p.id}`, p.source_product,
      { reportDate: p.report_date, holidays: p.holidays }, withPredecessorPrefix(mine, prefix)))
  }
  if (left.size) groups.push(group('', source.name || '', source.source_product, {}, rows.filter(r => left.has(r))))
  return groups
}

/** Every Project of every group, by name: { tbID, tbName, group }. */
export function projectsOfGroups(groups) {
  return groups
    .flatMap(group => group.rows.filter(r => r.tbType === 'Project').map(r => ({ tbID: String(r.tbID), tbName: r.tbName || String(r.tbID), group })))
    .sort((a, b) => a.tbName.localeCompare(b.tbName))
}
