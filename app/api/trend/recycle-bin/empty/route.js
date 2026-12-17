// POST /api/trend/recycle-bin/empty — Empty recycle bin (Project trends, Jim 17 Dec 2026). Removes for good only the
// snapshots deleted more than 7 days ago, for everyone. A global admin empties the picked organisation, or every
// organisation at once with { everywhere: true }; anyone else only the rows they may act on (canActOn) in their tenant.
// Body { dryRun: true } only counts.
import { trendRequest } from '@/lib/trend/request'
import { TrendStoreError } from '@/lib/trend/store'
import { listArchive, removeArchive } from '@/lib/trend/archive'
import { canActOn, canEmpty } from '@/lib/trend/archiveRules'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function POST(request) {
  const r = await trendRequest(request, { needTenant: false })
  if (r.fail) return r.fail
  const { cfg, filter, user, access } = r
  let body = {}
  try { body = await request.json() } catch { /* no body = defaults */ }
  const everywhere = access.scope === 'all' && body?.everywhere === true
  if (!everywhere && filter.error) return Response.json({ error: filter.error }, { status: 400 })
  try {
    const now = Date.now()
    const rows = (await listArchive(cfg, everywhere ? { everywhere: true } : filter, { state: 'deleted', max: 10000 }))
      .filter(s => canEmpty(s, now) && canActOn(user, access, s))
    if (body?.dryRun === true) return Response.json({ count: rows.length, removed: 0 })
    let removed = 0
    for (const s of rows) { await removeArchive(cfg, s.documentId); removed++ }
    console.log(`trend-recycle-bin: ${removed} removed for good by ${user.email}${everywhere ? ' (every organisation)' : ''}`)
    return Response.json({ count: rows.length, removed })
  } catch (e) {
    return Response.json({ error: e.message || 'The trend store could not be read' }, { status: e instanceof TrendStoreError ? e.status : 500 })
  }
}
