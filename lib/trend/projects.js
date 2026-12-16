// lib/trend/projects.js — pure. Trend history follows the Project Number (field version 4, Jim 16 Dec 2026): the
// Trends pages pick a Project, not a pubset, and see its snapshots from whatever pubset they came through.
import { TREND_FIELD_VERSION, TREND_MIN_FIELD_VERSION, normalizeProjectNumber } from '@/lib/trend/fields'

export const usableVersion = (v) => Number(v) >= TREND_MIN_FIELD_VERSION && Number(v) <= TREND_FIELD_VERSION

/**
 * The Projects in a tenant's snapshot list (small fields), one per Project Number, named as in its newest snapshot.
 * @returns {{ number, name, snapshots, lastReportDate, pubset }[]} sorted by number
 */
export function projectsOfList(list = []) {
  const out = new Map()
  const newestFirst = [...list].sort((a, b) => String(b.report_date).localeCompare(String(a.report_date))
    || String(b.captured_at).localeCompare(String(a.captured_at)))
  for (const s of newestFirst) {
    if (!usableVersion(s.field_version)) continue
    for (const p of Array.isArray(s.project_list) ? s.project_list : []) {
      const number = normalizeProjectNumber(p?.number)
      if (!number) continue
      const seen = out.get(number)
      if (seen) { seen.snapshots++; continue }
      out.set(number, { number, name: String(p.name || ''), snapshots: 1, lastReportDate: s.report_date || '', pubset: s.pubset_name || '' })
    }
  }
  return [...out.values()].sort((a, b) => a.number.localeCompare(b.number))
}

/**
 * One snapshot per report date and label for a Project: when the same Project came through two pubsets on one
 * report date, the one captured last wins. Newest report date first, like the list.
 */
export function pickProjectSnapshots(list = []) {
  const best = new Map()
  for (const s of list) {
    if (!usableVersion(s.field_version)) continue
    const key = `${s.report_date}|${String(s.label || '').trim()}`
    const had = best.get(key)
    if (!had || String(s.captured_at) > String(had.captured_at)) best.set(key, s)
  }
  return [...best.values()].sort((a, b) => String(b.report_date).localeCompare(String(a.report_date))
    || String(b.captured_at).localeCompare(String(a.captured_at)))
}

/** The Project's row in one whole snapshot, found by its number. */
export const projectByNumber = (snapshot, number) =>
  (snapshot?.projects || []).find(p => normalizeProjectNumber(p.project_number) === normalizeProjectNumber(number)) || null
