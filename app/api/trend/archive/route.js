// /api/trend/archive — the Trends page's Archive and Recycle bin (Project trends, Jim 17 Dec 2026; plan: tbcdn
// "Project Trends Delete Archive and Recycle Bin Plan.md"). Same tenant rule as the snapshot list (lib/trend/access.js);
// who may act: lib/trend/archiveRules.js canActOn (GLOBAL_ADMIN, who captured it, the pubset owner, the company's
// Administrators). Everyone else in the tenant sees the rows read only.
//   GET  ?state=archived|deleted[&customer_id=]           the rows, newest move first
//   POST { ids, action: 'archive' | 'delete', reason }      move live snapshots there (delete = recycle bin, 7 days)
import { trendRequest, readIds } from '@/lib/trend/request'
import { snapshotInTenant } from '@/lib/trend/access'
import { getSnapshot, TrendStoreError } from '@/lib/trend/store'
import { listArchive, archiveSnapshot } from '@/lib/trend/archive'
import { canActOn, canRestore, canEmpty, restoreUntil, MAX_REASON } from '@/lib/trend/archiveRules'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

const storeFail = (e) => Response.json({ error: e.message || 'The trend store could not be read' }, { status: e instanceof TrendStoreError ? e.status : 500 })

export async function GET(request) {
  const r = await trendRequest(request)
  if (r.fail) return r.fail
  const { cfg, filter, user, access, params } = r
  const state = params.get('state') === 'archived' ? 'archived' : 'deleted'
  try {
    const now = Date.now()
    const rows = await listArchive(cfg, filter, { state })
    return Response.json({
      state,
      rows: rows.map(s => ({
        id: s.documentId, projects: String(s.project_numbers || '').split('|').filter(Boolean), pubsetId: s.pubset_id,
        pubset: s.pubset_name, product: s.source_product, reportDate: s.report_date, label: s.label || '', bars: s.bar_count,
        allocations: !!s.includes_allocations, capturedBy: s.captured_by, capturedAt: s.captured_at, version: s.field_version,
        state: s.state, movedAt: s.moved_at, movedBy: s.moved_by, reason: s.reason || '',
        restoreUntil: restoreUntil(s), canRestore: canRestore(s, now), canEmpty: canEmpty(s, now), canAct: canActOn(user, access, s),
      })),
    })
  } catch (e) {
    if (e instanceof TrendStoreError && e.upstream === 404) {
      return Response.json({ error: 'The trend store has no archive yet: deploy the new tbtrend-strapi image (Trend archive).' }, { status: 503 })
    }
    return storeFail(e)
  }
}

export async function POST(request) {
  const r = await trendRequest(request)
  if (r.fail) return r.fail
  const { cfg, filter, user, access } = r
  const read = await readIds(request)
  if (read.error) return Response.json({ error: read.error }, { status: 400 })
  const state = read.body?.action === 'archive' ? 'archived' : read.body?.action === 'delete' ? 'deleted' : ''
  if (!state) return Response.json({ error: "action must be 'archive' or 'delete'." }, { status: 400 })
  const reason = String(read.body?.reason || '').trim().slice(0, MAX_REASON)
  const done = []
  const refused = []
  for (const id of read.ids) {
    try {
      const snap = await getSnapshot(cfg, id)
      if (!snap || !snapshotInTenant(filter, snap)) { refused.push({ id, why: 'not found' }); continue }
      if (!canActOn(user, access, snap)) { refused.push({ id, why: 'only the person who captured it, the pubset owner or an Administrator may do that' }); continue }
      await archiveSnapshot(cfg, snap, { state, by: user.email, reason })
      done.push(id)
    } catch (e) {
      refused.push({ id, why: e.message })
    }
  }
  console.log(`trend-archive: ${state} ${done.length} by ${user.email}, ${refused.length} refused`)
  return Response.json({ state, done, refused }, { status: done.length || !refused.length ? 200 : 409 })
}
