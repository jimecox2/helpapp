// lib/trend/archiveRules.js — pure rules of the trend archive and recycle bin (Project trends, Jim 17 Dec 2026; plan:
// tbcdn "Project Trends Delete Archive and Recycle Bin Plan.md"). No fetch, no auth: tests load it directly.
//
// Archive moves a snapshot into the trend Strapi's `trend-archives` (state 'archived', kept until restored). Delete moves
// it there too, state 'deleted': the recycle bin, restorable for RESTORE_DAYS. Empty recycle bin removes only rows
// deleted more than RESTORE_DAYS ago, for everyone (GLOBAL_ADMIN too). Nothing runs on a timer.
import { isAdminRole } from '@/lib/auth/roles'
import { normalizeProjectNumber } from '@/lib/trend/fields'

export const RESTORE_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

/** Every attribute of a trend snapshot: copied as is into the archive and back. */
export const SNAPSHOT_FIELDS = ['pubset_id', 'pubset_name', 'source_product', 'owner', 'Customer_id', 'report_date', 'label',
  'captured_at', 'captured_by', 'includes_allocations', 'bar_count', 'field_version', 'project_numbers', 'project_list',
  'bars', 'metadata', 'projects']
export const ARCHIVE_FIELDS = ['state', 'moved_at', 'moved_by', 'original_id', 'reason']
export const ARCHIVE_STATES = ['archived', 'deleted']
export const MAX_REASON = 200

const lower = (s) => String(s || '').trim().toLowerCase()

/**
 * May this user archive, delete or restore this snapshot (small fields are enough)? Jim, 17 Dec 2026:
 * GLOBAL_ADMIN (any organisation), the person who pressed Capture (`captured_by`), the pubset owner, and an
 * Administrator of the snapshot's company. The tenant check (snapshotInTenant) still runs first on the server.
 */
export function canActOn(user, access, snap) {
  if (!user?.email || !access || !snap) return false
  if (access.scope === 'all') return true
  const me = lower(user.email)
  if (lower(snap.captured_by) === me || lower(snap.owner) === me) return true
  return isAdminRole(user.primary_role) && !!user.customer_id && String(user.customer_id) === String(snap.Customer_id || '')
}

const ms = (v) => { const t = new Date(v || '').getTime(); return Number.isNaN(t) ? NaN : t }

/** The last moment a deleted row can be restored (ISO), or '' for an archived row (no limit). */
export function restoreUntil(row) {
  if (row?.state !== 'deleted') return ''
  const t = ms(row.moved_at)
  return Number.isNaN(t) ? '' : new Date(t + RESTORE_DAYS * DAY_MS).toISOString()
}

/** Archived rows can always come back; deleted ones for RESTORE_DAYS after they were deleted. */
export function canRestore(row, now = Date.now()) {
  if (row?.state === 'archived') return true
  if (row?.state !== 'deleted') return false
  const until = ms(restoreUntil(row))
  return !Number.isNaN(until) && now <= until
}

/** Empty recycle bin takes only rows deleted more than RESTORE_DAYS ago (a row with no date counts as old). */
export function canEmpty(row, now = Date.now()) {
  if (row?.state !== 'deleted') return false
  const until = ms(restoreUntil(row))
  return Number.isNaN(until) || now > until
}

/** A live snapshot already holding the row's pubset, report date and label blocks its restore (or null). */
export function restoreConflict(row, liveRows = []) {
  const label = String(row?.label || '').trim()
  return liveRows.find(s => Number(s.pubset_id) === Number(row?.pubset_id) && String(s.report_date) === String(row?.report_date)
    && String(s.label || '').trim() === label) || null
}

const pick = (obj, fields) => Object.fromEntries(fields.filter(f => obj?.[f] !== undefined).map(f => [f, obj[f]]))

/** The archive entry for a whole snapshot. */
export function toArchiveData(snap, { state, by, reason = '', now = new Date() }) {
  if (!ARCHIVE_STATES.includes(state)) throw new Error(`Bad archive state ${state}`)
  return {
    ...pick(snap, SNAPSHOT_FIELDS),
    state,
    moved_at: new Date(now).toISOString(),
    moved_by: lower(by),
    original_id: String(snap?.documentId || ''),
    reason: String(reason || '').trim().slice(0, MAX_REASON),
  }
}

/** The live snapshot made again from an archive entry. */
export const toSnapshotData = (row) => pick(row, SNAPSHOT_FIELDS)

/**
 * Report date rule (Jim, 17 Dec 2026, per Project Number): a capture is refused when a Project in it already has a
 * live snapshot with a later report date. `latest` is projectsOfList() of the tenant's live snapshots.
 * @returns {{ number, name, lastReportDate, pubset }[]} the Projects (pubset: where that later snapshot is) that block the capture (empty = go ahead)
 */
export function reportDateProblems(projectList = [], reportDate, latest = []) {
  const last = new Map(latest.map(p => [normalizeProjectNumber(p.number), p]))
  const out = []
  for (const p of projectList) {
    const number = normalizeProjectNumber(p?.number)
    const was = last.get(number)?.lastReportDate || ''
    if (number && was && String(was) > String(reportDate)) {
      out.push({ number, name: String(p.name || ''), lastReportDate: was, pubset: String(last.get(number)?.pubset || '') })
    }
  }
  return out
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const showDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? `${m[3]}-${MONTHS[Number(m[2]) - 1]}-${m[1]}` : String(iso || '')
}

/** The message for a refused capture (same words as the app's popup, tbrunp tbTrendRules.js). */
export function reportDateMessage(problems, reportDate) {
  const list = problems.map(p => `${p.number} (${showDate(p.lastReportDate)}${p.pubset ? `, pubset "${p.pubset}"` : ''})`).join(', ')
  const latest = problems.map(p => p.lastReportDate).sort().pop()
  return `Report date ${showDate(reportDate)} is before the last snapshot of ${list}. A trend only moves forward: each `
    + 'snapshot is a point in time, and an earlier one would break the Earned Value line and the history. '
    + `Set the report date to ${showDate(latest)} or later, publish, and capture again. If that snapshot was wrong, `
    + 'delete it on the Trends page first.'
}
