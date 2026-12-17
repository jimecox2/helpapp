// POST /api/trend/restore { ids } — put archived or deleted snapshots back into the live list (Project trends, Jim
// 17 Dec 2026). Deleted ones only within 7 days; refused when a live snapshot already holds the same pubset, report
// date and label. Who may: lib/trend/archiveRules.js canActOn.
import { trendRequest, readIds } from '@/lib/trend/request'
import { snapshotInTenant } from '@/lib/trend/access'
import { findSnapshots } from '@/lib/trend/store'
import { getArchive, restoreArchive } from '@/lib/trend/archive'
import { canActOn, canRestore, restoreConflict, showDate } from '@/lib/trend/archiveRules'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function POST(request) {
  const r = await trendRequest(request)
  if (r.fail) return r.fail
  const { cfg, filter, user, access } = r
  const read = await readIds(request)
  if (read.error) return Response.json({ error: read.error }, { status: 400 })
  const done = []
  const refused = []
  for (const id of read.ids) {
    try {
      const row = await getArchive(cfg, id)
      if (!row || !snapshotInTenant(filter, row)) { refused.push({ id, why: 'not found' }); continue }
      if (!canActOn(user, access, row)) { refused.push({ id, why: 'only the person who captured it, the pubset owner or an Administrator may do that' }); continue }
      if (!canRestore(row)) { refused.push({ id, why: 'deleted more than 7 days ago, it can no longer be restored' }); continue }
      const clash = restoreConflict(row, await findSnapshots(cfg, row.pubset_id, row.report_date))
      if (clash) {
        refused.push({ id, why: `${row.pubset_name || row.pubset_id} already has a snapshot on ${showDate(row.report_date)}${row.label ? ` labelled "${row.label}"` : ' without a label'}; delete or archive that one first` })
        continue
      }
      await restoreArchive(cfg, row)
      done.push(id)
    } catch (e) {
      refused.push({ id, why: e.message })
    }
  }
  console.log(`trend-restore: ${done.length} by ${user.email}, ${refused.length} refused`)
  return Response.json({ done, refused }, { status: done.length || !refused.length ? 200 : 409 })
}
