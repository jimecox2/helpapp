// GET /api/trend/snapshots — the Trends page's list (Project trends, Jim 16 Dec 2026). Small fields only, one tenant
// (lib/trend/access.js). A global admin first gets the organisations (no customer_id), then one organisation's list.
// Query: customer_id (global admin only), pubset, from, to (YYYY-MM-DD, included).
import { trendRequest, isoParam } from '@/lib/trend/request'
import { listSnapshots, listCustomerIds, TrendStoreError } from '@/lib/trend/store'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const r = await trendRequest(request, { needTenant: false })
  if (r.fail) return r.fail
  const { cfg, access, filter, params } = r
  try {
    if (filter.error) {
      if (access.scope !== 'all') return Response.json({ error: filter.error }, { status: 400 })
      return Response.json({ all: true, organisations: await listCustomerIds(cfg), snapshots: [] })
    }
    const pubset = Number(params.get('pubset')) || undefined
    const snapshots = await listSnapshots(cfg, filter, { pubsetId: pubset, from: isoParam(params.get('from')), to: isoParam(params.get('to')) })
    const all = pubset ? await listSnapshots(cfg, filter, { max: 2000 }) : snapshots
    const pubsets = [...new Map(all.map(s => [s.pubset_id, { id: s.pubset_id, name: s.pubset_name, product: s.source_product }])).values()]
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
    return Response.json({
      all: access.scope === 'all',
      tenant: filter.customerId || filter.owner,
      pubsets,
      snapshots: snapshots.map(s => ({
        id: s.documentId, pubsetId: s.pubset_id, pubset: s.pubset_name, product: s.source_product, reportDate: s.report_date,
        label: s.label || '', bars: s.bar_count, allocations: !!s.includes_allocations, capturedBy: s.captured_by,
        capturedAt: s.captured_at, version: s.field_version,
      })),
    })
  } catch (e) {
    const status = e instanceof TrendStoreError ? e.status : 500
    return Response.json({ error: e.message || 'The trend store could not be read' }, { status })
  }
}
