// Project trends: the trend Strapi client (lib/trend/store.js) against a small fake Strapi 5. No network.
// Run:  npm run test:trend
import assert from 'node:assert/strict'
import http from 'node:http'
import { planUpsert, upsertSnapshot, findSnapshots, trendEnabled, trendStoreConfig } from '@/lib/trend/store'

// --- pure rules ------------------------------------------------------------------------------------
assert.equal(trendEnabled({ TREND_ENABLED: 'true' }), true)
assert.equal(trendEnabled({ TREND_ENABLED: 'TRUE ' }), true)
assert.equal(trendEnabled({ TREND_ENABLED: '1' }), false)
assert.equal(trendEnabled({}), false)
assert.equal(trendStoreConfig({ TREND_STRAPI_URL: 'http://x/api/' }), null, 'no token = not set up')
assert.deepEqual(trendStoreConfig({ TREND_STRAPI_URL: 'http://x/api/', TREND_STRAPI_TOKEN: 't' }), { url: 'http://x/api', token: 't' })

assert.deepEqual(planUpsert([]), { replace: null, kept: 0 })
assert.deepEqual(planUpsert([{ documentId: 'a', label: '' }]), { replace: { documentId: 'a', label: '' }, kept: 0 })
assert.deepEqual(planUpsert([{ documentId: 'a', label: 'Month end' }]), { replace: null, kept: 1 })
assert.equal(planUpsert([{ documentId: 'a', label: 'Month end' }, { documentId: 'b', label: null }]).replace.documentId, 'b')

// --- fake trend Strapi 5 (flat rows, documentId) -----------------------------------------------------
const rows = []
let next = 1
const seen = []
const server = await new Promise(res => {
  const s = http.createServer(async (req, r) => {
    const send = (code, body) => { r.statusCode = code; r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)) }
    if (req.headers.authorization !== 'Bearer trend-token') return send(401, { error: { message: 'Missing or invalid credentials' } })
    const url = new URL(req.url, 'http://x')
    let body = ''
    for await (const c of req) body += c
    seen.push(`${req.method} ${url.pathname}`)
    if (req.method === 'GET' && url.pathname === '/api/trend-snapshots') {
      const pid = Number(url.searchParams.get('filters[pubset_id][$eq]'))
      const date = url.searchParams.get('filters[report_date][$eq]')
      const fields = [...url.searchParams].filter(([k]) => k.startsWith('fields[')).map(([, v]) => v)
      assert.ok(fields.length > 0 && !fields.includes('bars'), 'lists ask for the small fields only')
      const data = rows.filter(x => x.pubset_id === pid && x.report_date === date)
        .map(x => Object.fromEntries([['id', x.id], ['documentId', x.documentId], ...fields.map(f => [f, x[f]])]))
      return send(200, { data, meta: {} })
    }
    if (req.method === 'POST' && url.pathname === '/api/trend-snapshots') {
      const row = { id: next, documentId: `doc${next++}`, ...JSON.parse(body).data }
      rows.push(row)
      return send(201, { data: row })
    }
    const m = url.pathname.match(/^\/api\/trend-snapshots\/(\w+)$/)
    if (req.method === 'PUT' && m) {
      const row = rows.find(x => x.documentId === m[1])
      if (!row) return send(404, { error: { message: 'Not Found' } })
      Object.assign(row, JSON.parse(body).data)
      return send(200, { data: row })
    }
    send(404, { error: { message: `no stub for ${req.method} ${url.pathname}` } })
  }).listen(0, '127.0.0.1', () => res(s))
})
const cfg = { url: `http://127.0.0.1:${server.address().port}/api`, token: 'trend-token' }
const snap = (label, bars = 3) => ({
  meta: { pubset_id: 7, report_date: '2026-09-21', label, bar_count: bars, captured_by: 'pm@example.com' },
  bars: Array.from({ length: bars }, (_, i) => ({ tb_id: String(i) })), metadata: [], projects: [],
})

try {
  const a = await upsertSnapshot(cfg, snap(''))
  assert.deepEqual(a, { status: 'captured', documentId: 'doc1', kept: 0 })
  const b = await upsertSnapshot(cfg, snap('', 5))
  assert.deepEqual(b, { status: 'replaced', documentId: 'doc1', kept: 0 }, 'same date, no label: replaced')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].bars.length, 5)
  const c = await upsertSnapshot(cfg, snap('Month end'))
  assert.equal(c.status, 'replaced', 'a labelled capture replaces an unlabelled one of the same date')
  assert.equal(rows[0].label, 'Month end')
  const d = await upsertSnapshot(cfg, snap(''))
  assert.deepEqual(d, { status: 'captured', documentId: 'doc2', kept: 1 }, 'a labelled snapshot is kept')
  assert.equal(rows.length, 2)
  assert.equal((await findSnapshots(cfg, 7, '2026-09-21')).length, 2)
  assert.equal((await findSnapshots(cfg, 7, '2026-09-28')).length, 0)

  await assert.rejects(upsertSnapshot({ ...cfg, token: 'wrong' }, snap('')), e => e.status === 502 && /trend store/.test(e.message))
  await assert.rejects(findSnapshots({ url: 'http://127.0.0.1:1/api', token: 't' }, 7, '2026-09-21'), e => e.status === 503)
  console.log('trend store: all tests passed')
} finally {
  server.close()
}
