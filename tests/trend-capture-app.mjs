// Project trends in the running app: POST /api/ai/trend-capture (what the app calls at /ai/trend-capture).
// Run:  npm run build && npm run test:trend:app   (main Strapi and trend Strapi are stubs: nothing leaves the box)
import http from 'node:http'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const load = (n) => JSON.parse(readFileSync(new URL(`./fixtures/trend/${n}.json`, import.meta.url), 'utf8'))
const USERS = {
  'jwt-pm': { id: 2, email: 'pm@example.com', username: 'pm', primary_role: 'Project Manager' },
  'jwt-other': { id: 3, email: 'other@example.com', username: 'other', primary_role: 'Project Manager' },
}
const pubset = {
  name: 'Demo portfolio', owner: 'pm@example.com', Customer_id: 'TB-TEST000001', source_product: 'Costbars',
  trend_capture: true, tb: load('tb'), tbmdjoined: load('tbmdjoined'), tbadminpanel: load('tbadminpanel'), tbschema: [],
}
const mainCalls = []

// Main Strapi (v4 shape): pubset 7 belongs to pm@example.com; pubset 8 has Trend off.
const main = await new Promise(res => {
  const s = http.createServer((req, r) => {
    const url = new URL(req.url, 'http://x')
    const p = url.pathname.replace(/^\/api/, '')
    const who = USERS[(req.headers.authorization || '').replace('Bearer ', '')]
    const send = (code, body) => { r.statusCode = code; r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)) }
    mainCalls.push(`${req.method} ${p}`)
    if (!who) return send(401, { error: 'no login' })
    if (p === '/users/me') return send(200, who)
    if (p === '/timebars' && url.searchParams.get('filters[id][$eq]')) return send(200, { data: [{ id: Number(url.searchParams.get('filters[id][$eq]')), attributes: {} }] })
    if (p === '/timebars/7' || p === '/timebars/8') {
      if (who.email !== pubset.owner) return send(404, { error: 'Not Found' })
      const attrs = p.endsWith('/8') ? { ...pubset, trend_capture: false } : pubset
      return send(200, { data: { id: Number(p.slice(-1)), attributes: attrs } })
    }
    send(404, { error: `no stub for ${req.method} ${p}` })
  }).listen(0, '127.0.0.1', () => res(s))
})

// Trend Strapi (Strapi 5: flat rows, documentId), token "trend-token" only.
const snapshots = []
const trend = await new Promise(res => {
  const s = http.createServer(async (req, r) => {
    const send = (code, body) => { r.statusCode = code; r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)) }
    if (req.headers.authorization !== 'Bearer trend-token') return send(401, { error: { message: 'bad token' } })
    const url = new URL(req.url, 'http://x')
    let body = ''
    for await (const c of req) body += c
    if (req.method === 'GET') {
      const pid = Number(url.searchParams.get('filters[pubset_id][$eq]'))
      const date = url.searchParams.get('filters[report_date][$eq]')
      return send(200, { data: snapshots.filter(x => x.pubset_id === pid && x.report_date === date).map(x => ({ documentId: x.documentId, label: x.label })) })
    }
    if (req.method === 'POST') {
      const row = { documentId: `doc${snapshots.length + 1}`, ...JSON.parse(body).data }
      snapshots.push(row)
      return send(201, { data: row })
    }
    if (req.method === 'PUT') {
      const row = snapshots.find(x => x.documentId === url.pathname.split('/').pop())
      Object.assign(row, JSON.parse(body).data)
      return send(200, { data: row })
    }
    send(404, { error: { message: 'no stub' } })
  }).listen(0, '127.0.0.1', () => res(s))
})

const start = (port, extra) => {
  const env = { ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1', AUTH_SECRET: 'test-secret-for-trends-0123456',
    CLOUD_API_URL: `http://127.0.0.1:${main.address().port}/api`, STRAPI_URL: `http://127.0.0.1:${main.address().port}/api`,
    TREND_STRAPI_URL: `http://127.0.0.1:${trend.address().port}/api`, TREND_STRAPI_TOKEN: 'trend-token', ...extra }
  return spawn('npx', ['next', 'start', '-p', String(port), '-H', '127.0.0.1'], { env, stdio: 'ignore', detached: true })
}
const ready = async (base) => {
  for (let i = 0; i < 60; i++) {
    try { await fetch(base + '/robots.txt'); return } catch { await new Promise(r => setTimeout(r, 500)) }
  }
  throw new Error(`${base} did not start`)
}
const capture = (base, body, jwt = 'jwt-pm') => fetch(`${base}/api/ai/trend-capture`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
  body: JSON.stringify(body),
})

const on = start(3294, { TREND_ENABLED: 'true' })
const off = start(3295, { TREND_ENABLED: '' })
const onBase = 'http://127.0.0.1:3294'
const offBase = 'http://127.0.0.1:3295'
try {
  await ready(onBase)
  await ready(offBase)

  // Off: the route does not exist for the app.
  assert.equal((await capture(offBase, { pubsetId: 7 })).status, 404)

  // Login, body, access, Trend tick.
  assert.equal((await capture(onBase, { pubsetId: 7 }, null)).status, 401)
  assert.equal((await capture(onBase, { pubsetId: 'x' })).status, 400)
  assert.equal((await capture(onBase, { pubsetId: 7 }, 'jwt-other')).status, 403, 'another user cannot read the pubset')
  const notTicked = await capture(onBase, { pubsetId: 8 })
  assert.equal(notTicked.status, 409)
  assert.equal(snapshots.length, 0)

  // Capture: no allocations, report date from the published admin panel.
  const first = await capture(onBase, { pubsetId: 7, statusDate: '21-Sep-2026', includeL5: false })
  assert.equal(first.status, 200, await first.clone().text())
  const a = await first.json()
  assert.equal(a.status, 'captured')
  assert.equal(a.reportDate, '2026-09-21')
  assert.equal(a.barCount, 23)
  assert.equal(snapshots.length, 1)
  assert.equal(snapshots[0].owner, 'pm@example.com')
  assert.equal(snapshots[0].Customer_id, 'TB-TEST000001')
  assert.equal(snapshots[0].captured_by, 'pm@example.com')
  assert.equal(snapshots[0].includes_allocations, false)
  assert.equal(snapshots[0].bars.length, 23)
  assert.ok(Array.isArray(snapshots[0].metadata) && Array.isArray(snapshots[0].projects))
  assert.ok(mainCalls.some(c => c.startsWith('GET /timebars/7')), 'pubset read from the main Strapi')

  // Same report date, with allocations: replaces the unlabelled one.
  const again = await (await capture(onBase, { pubsetId: 7, includeL5: true })).json()
  assert.equal(again.status, 'replaced')
  assert.equal(again.barCount, 27)
  assert.equal(snapshots.length, 1)

  // A label keeps the snapshot from being replaced; the next capture is added beside it.
  assert.equal((await (await capture(onBase, { pubsetId: 7, label: 'November month end' })).json()).status, 'replaced')
  const added = await (await capture(onBase, { pubsetId: 7 })).json()
  assert.equal(added.status, 'captured')
  assert.equal(added.keptLabelled, 1)
  assert.equal(snapshots.length, 2)
  assert.equal(snapshots[0].label, 'November month end')

  console.log('trend capture app: all tests passed')
} finally {
  for (const p of [on, off]) { try { process.kill(-p.pid) } catch { /* gone */ } }
  main.close()
  trend.close()
}
