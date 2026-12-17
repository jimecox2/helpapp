// GET /api/trend/snapshots — the Trends page's list (Project trends, Jim 16 Dec 2026). Small fields only, one tenant
// (lib/trend/access.js). A global admin first gets the organisations (no customer_id), then one organisation's list.
// Query: customer_id (global admin only), project (a Project Number: its snapshots from any pubset), from, to
// (YYYY-MM-DD, included). canAct: may this caller archive or delete the row (lib/trend/archiveRules.js). Trend history follows the Project Number (field version 4, Jim 16 Dec 2026).
import { trendRequest, isoParam } from '@/lib/trend/request'
import { listSnapshots, listCustomerIds, TrendStoreError } from '@/lib/trend/store'
import { normalizeProjectNumber } from '@/lib/trend/fields'
import { projectsOfList, pickProjectSnapshots, usableVersion } from '@/lib/trend/projects'
import { canActOn } from '@/lib/trend/archiveRules'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const r = await trendRequest(request, { needTenant: false })
  if (r.fail) return r.fail
  const { cfg, access, filter, params, user } = r
  try {
    if (filter.error) {
      if (access.scope !== 'all') return Response.json({ error: filter.error }, { status: 400 })
      return Response.json({ all: true, organisations: await listCustomerIds(cfg), snapshots: [] })
    }
    const project = normalizeProjectNumber(params.get('project'))
    const range = { from: isoParam(params.get('from')), to: isoParam(params.get('to')) }
    const listed = await listSnapshots(cfg, filter, { projectNumber: project || undefined, ...range })
    // older layouts are not shown: Projects were not keyed by their number before field version 4
    const snapshots = project ? pickProjectSnapshots(listed) : listed.filter(s => usableVersion(s.field_version))
    const all = project || range.from || range.to ? await listSnapshots(cfg, filter, { max: 2000 }) : listed
    return Response.json({
      all: access.scope === 'all',
      tenant: filter.customerId || filter.owner,
      projects: projectsOfList(all),
      snapshots: snapshots.map(s => ({
        id: s.documentId, projects: String(s.project_numbers || '').split('|').filter(Boolean), pubsetId: s.pubset_id, pubset: s.pubset_name, product: s.source_product, reportDate: s.report_date,
        label: s.label || '', bars: s.bar_count, allocations: !!s.includes_allocations, capturedBy: s.captured_by,
        capturedAt: s.captured_at, version: s.field_version, owner: s.owner || '', canAct: canActOn(user, access, s),
      })),
    })
  } catch (e) {
    const status = e instanceof TrendStoreError ? e.status : 500
    return Response.json({ error: e.message || 'The trend store could not be read' }, { status })
  }
}
