// lib/trend/archive.js — server only. The trend archive and recycle bin in the trend Strapi (collection
// `trend-archives`, same attributes as `trend-snapshots` plus state, moved_at, moved_by, original_id, reason;
// Jim, 17 Dec 2026). Rules: lib/trend/archiveRules.js. Every call uses TREND_STRAPI_TOKEN (lib/trend/store.js).
//
// A move is two calls: copy, then delete the original. If the delete fails the copy is removed again, so nothing
// is lost or doubled; the caller is told nothing changed.
import { call, fieldsQuery, tenantQuery, TrendStoreError, SNAPSHOT_LIST_FIELDS } from '@/lib/trend/store'
import { toArchiveData, toSnapshotData, ARCHIVE_FIELDS, ARCHIVE_STATES } from '@/lib/trend/archiveRules'

export const ARCHIVE_LIST_FIELDS = [...SNAPSHOT_LIST_FIELDS, ...ARCHIVE_FIELDS]

const idOk = (id) => /^[a-z0-9]{10,40}$/i.test(String(id || ''))

/**
 * One tenant's archive rows (small fields), state 'archived' | 'deleted' | '' (both), newest move first.
 * filter { everywhere: true } = every organisation (only for a global admin's Empty recycle bin).
 */
export async function listArchive(cfg, filter, { state = '', projectNumber, max = 2000 } = {}) {
  if (!filter || filter.error) return []
  const parts = filter.everywhere ? [] : [tenantQuery(filter)]
  if (ARCHIVE_STATES.includes(state)) parts.push(`filters[state][$eq]=${state}`)
  if (projectNumber) parts.push(`filters[project_numbers][$contains]=${encodeURIComponent(`|${projectNumber}|`)}`)
  parts.push(fieldsQuery(ARCHIVE_LIST_FIELDS), 'sort[0]=moved_at:desc')
  const q = parts.join('&')
  const rows = []
  for (let page = 1; rows.length < max; page++) {
    const body = await call(cfg, `/trend-archives?${q}&pagination[page]=${page}&pagination[pageSize]=100`)
    const data = Array.isArray(body?.data) ? body.data : []
    rows.push(...data)
    if (page >= (body?.meta?.pagination?.pageCount || 1) || !data.length) break
  }
  return rows.slice(0, max)
}

/** One whole archive row, or null. */
export async function getArchive(cfg, documentId) {
  if (!idOk(documentId)) return null
  try {
    const body = await call(cfg, `/trend-archives/${encodeURIComponent(documentId)}`, { timeoutMs: 120000 })
    return body?.data || null
  } catch (e) {
    if (e instanceof TrendStoreError && e.upstream === 404) return null
    throw e
  }
}

async function move(cfg, { fromPath, toPath, data }) {
  const made = await call(cfg, toPath, { method: 'POST', body: JSON.stringify({ data }), timeoutMs: 120000 })
  const newId = made?.data?.documentId
  if (!newId) throw new TrendStoreError('The trend store did not save the copy, so nothing was moved.', 502)
  try {
    await call(cfg, fromPath, { method: 'DELETE' })
  } catch (e) {
    await call(cfg, `${toPath}/${encodeURIComponent(newId)}`, { method: 'DELETE' }).catch(() => {})
    throw new TrendStoreError(`Nothing was moved: the original could not be removed (${e.message})`, e.status || 502)
  }
  return newId
}

/** Archive or delete one whole snapshot (from getSnapshot). Answers the archive row's documentId. */
export function archiveSnapshot(cfg, snap, { state, by, reason }) {
  return move(cfg, {
    fromPath: `/trend-snapshots/${encodeURIComponent(snap.documentId)}`,
    toPath: '/trend-archives',
    data: toArchiveData(snap, { state, by, reason }),
  })
}

/** Put one whole archive row back into the live snapshots. Answers the new snapshot's documentId. */
export function restoreArchive(cfg, row) {
  return move(cfg, {
    fromPath: `/trend-archives/${encodeURIComponent(row.documentId)}`,
    toPath: '/trend-snapshots',
    data: toSnapshotData(row),
  })
}

/** Remove one archive row for good (Empty recycle bin). */
export async function removeArchive(cfg, documentId) {
  if (!idOk(documentId)) return
  await call(cfg, `/trend-archives/${encodeURIComponent(documentId)}`, { method: 'DELETE' })
}
