// Project trends in the running app: the Trends page, /api/trend/snapshots and the Excel download (/api/trend/export).
// Never two organisations: each caller gets one tenant, and ids from the browser outside it are ignored.
// Run:  npm run build && npm run test:trend:app   (main Strapi and trend Strapi are stubs)
import http from 'node:http'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import ExcelJS from 'exceljs'
import { encode } from 'next-auth/jwt'
import { buildSnapshot, reportDateOf } from '@/lib/trend/transform'

const SECRET = 'test-secret-for-trend-export-0123456'
const COOKIE = '__Secure-tbcloud.session-token'
const USERS = {
  'jwt-pm': { id: 2, email: 'pm@example.com', username: 'pm', primary_role: 'Project Manager', customer_id: 'TB-A' },
  'jwt-member': { id: 3, email: 'member@example.com', username: 'member', primary_role: 'Team Member', customer_id: 'TB-A' },
  'jwt-badmin': { id: 4, email: 'boss@b.example', username: 'boss', primary_role: 'Administrator', customer_id: 'TB-B' },
  'jwt-staff': { id: 5, email: 'staff@timebars.example', username: 'staff', primary_role: 'Team Member', customer_id: 'TB-Z' },
}
const load = (n) => JSON.parse(readFileSync(new URL(`./fixtures/trend/${n}.json`, import.meta.url), 'utf8'))
const fixture = { tb: load('tb'), reportDate: reportDateOf(load('tbadminpanel')) }
const numbered = (nums) => load('tbmdjoined').map(r => (nums[r.tbID] ? { ...r, tbMDProjectNumber: nums[r.tbID] } : r))
const ALPHA = { A012: 'PNX001', B013: 'PNX002', B007: 'PNX003' }
let n = 0
const snap = (pubset, reportDate, extra = {}, nums = ALPHA) => {
  const b = buildSnapshot({ ...fixture, tbmdjoined: numbered(nums), reportDate, pubset, capturedBy: pubset.owner, capturedAt: `${reportDate}T12:00:00.000Z` })
  n += 1
  return { documentId: `doc${String(n).padStart(10, '0')}`, ...b.meta, bars: b.bars, metadata: b.metadata, projects: b.projects, ...extra }
}
const A7 = { id: 7, name: 'Alpha programme', source_product: 'Timebars', owner: 'pm@example.com', Customer_id: 'TB-A' }
const A11 = { id: 11, name: 'Member project', source_product: 'Timebars', owner: 'member@example.com', Customer_id: 'TB-A' }
const B9 = { id: 9, name: 'Bravo secret', source_product: 'Costbars', owner: 'boss@b.example', Customer_id: 'TB-B' }
const STORE = [
  snap(A7, '2026-09-21'), snap(A7, '2026-09-28', { label: 'Month end' }), snap(A7, '2026-08-31', { field_version: 1 }),
  snap(A11, '2026-09-21', {}, { A012: 'MEM001' }), snap(B9, '2026-09-21'),
  // the same Project published through a renamed pubset: its history carries on under its number
  snap({ ...A7, id: 12, name: 'Alpha programme (renamed)' }, '2026-10-05', {}, { A012: 'PNX001' }),
]
const SMALL = ['documentId', 'pubset_id', 'pubset_name', 'source_product', 'owner', 'Customer_id', 'report_date', 'label',
  'captured_at', 'captured_by', 'includes_allocations', 'bar_count', 'field_version']

const listen = (handler) => new Promise(res => { const s = http.createServer(handler).listen(0, '127.0.0.1', () => res({ s, port: s.address().port })) })
const json = (r, code, body) => { r.statusCode = code; r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)) }

const strapi = await listen((req, r) => {
  const who = USERS[(req.headers.authorization || '').replace('Bearer ', '')]
  if (!who) return json(r, 401, { error: 'no login' })
  if (req.url.replace(/^\/api/, '').startsWith('/users/me')) return json(r, 200, who)
  // Add-ons (lib/license/addons.js): every user here has a live order with all of them, unless who.noAddons.
  if (req.url.replace(/^\/api/, '').startsWith('/orders')) return json(r, 200, { data: who.noAddons ? [] : [{ id: 1, attributes: { active_status: true, expires_on: '31-Dec-2099', addon_ai: true, addon_alerts: true, addon_trend: true, addon_ev: true, addon_activity: true } }] })
  json(r, 404, {})
})

const trendQueries = []
const ARCHIVE = []
let made = 0
const trend = await listen(async (req, r) => {
  if (req.headers.authorization !== 'Bearer trend-token') return json(r, 401, { error: { message: 'bad token' } })
  const url = new URL(req.url, 'http://x')
  const q = url.searchParams
  const [, , coll, id] = url.pathname.split('/')
  const ROWS = coll === 'trend-archives' ? ARCHIVE : coll === 'trend-snapshots' ? STORE : null
  if (!ROWS) return json(r, 404, { error: { message: 'Not Found' } })
  let body = ''
  for await (const c of req) body += c
  if (req.method === 'POST') {
    made += 1
    const row = { documentId: `new${String(made).padStart(10, '0')}`, ...JSON.parse(body).data }
    ROWS.push(row)
    return json(r, 201, { data: row })
  }
  if (req.method === 'DELETE') {
    const i = ROWS.findIndex(x => x.documentId === id)
    if (i < 0) return json(r, 404, { error: { message: 'Not Found' } })
    ROWS.splice(i, 1)
    r.statusCode = 204
    return r.end()
  }
  if (id) {
    const row = ROWS.find(x => x.documentId === id)
    return row ? json(r, 200, { data: row }) : json(r, 404, { data: null, error: { status: 404, message: 'Not Found' } })
  }
  trendQueries.push(url.search)
  let rows = ROWS.slice()
  if (q.get('filters[Customer_id][$eq]')) rows = rows.filter(x => x.Customer_id === q.get('filters[Customer_id][$eq]'))
  if (q.get('filters[owner][$eqi]')) rows = rows.filter(x => x.owner.toLowerCase() === q.get('filters[owner][$eqi]').toLowerCase())
  if (q.get('filters[state][$eq]')) rows = rows.filter(x => x.state === q.get('filters[state][$eq]'))
  if (q.get('filters[project_numbers][$contains]')) rows = rows.filter(x => String(x.project_numbers || '').includes(q.get('filters[project_numbers][$contains]')))
  if (q.get('filters[pubset_id][$eq]')) rows = rows.filter(x => x.pubset_id === Number(q.get('filters[pubset_id][$eq]')))
  if (q.get('filters[report_date][$eq]')) rows = rows.filter(x => x.report_date === q.get('filters[report_date][$eq]'))
  if (q.get('filters[report_date][$gte]')) rows = rows.filter(x => x.report_date >= q.get('filters[report_date][$gte]'))
  if (q.get('filters[report_date][$lte]')) rows = rows.filter(x => x.report_date <= q.get('filters[report_date][$lte]'))
  rows.sort((a, b) => b.report_date.localeCompare(a.report_date))
  const fields = [...q.keys()].filter(k => k.startsWith('fields[')).map(k => q.get(k))
  const out = rows.map(x => Object.fromEntries(['documentId', ...fields].map(f => [f, x[f]])))
  json(r, 200, { data: out, meta: { pagination: { page: 1, pageSize: 100, pageCount: 1, total: out.length } } })
})

const start = (port, extra = {}) => spawn('npx', ['next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
  env: { ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1', AUTH_SECRET: SECRET,
    CLOUD_API_URL: `http://127.0.0.1:${strapi.port}/api`, STRAPI_URL: `http://127.0.0.1:${strapi.port}/api`,
    TREND_STRAPI_URL: `http://127.0.0.1:${trend.port}/api`, TREND_STRAPI_TOKEN: 'trend-token',
    GLOBAL_ADMIN: 'staff@timebars.example', ...extra },
  stdio: 'ignore', detached: true,
})
const ready = async (base) => {
  for (let i = 0; i < 60; i++) { try { await fetch(base + '/robots.txt'); return } catch { await new Promise(r => setTimeout(r, 500)) } }
  throw new Error(`${base} did not start`)
}
const cookieFor = async jwt => `${COOKIE}=${await encode({
  token: { id: USERS[jwt].id, email: USERS[jwt].email, name: USERS[jwt].username, jwt,
    primary_role: USERS[jwt].primary_role, customer_id: USERS[jwt].customer_id },
  secret: SECRET, salt: COOKIE })}`

const off = start(3295, { TREND_ENABLED: 'false' })
const on = start(3296, { TREND_ENABLED: 'true' })
const offBase = 'http://127.0.0.1:3295'
const base = 'http://127.0.0.1:3296'
const kill = () => { for (const p of [off, on]) try { process.kill(-p.pid) } catch {} }

try {
  await ready(offBase)
  await ready(base)
  const pm = await cookieFor('jwt-pm')
  const member = await cookieFor('jwt-member')
  const badmin = await cookieFor('jwt-badmin')
  const staff = await cookieFor('jwt-staff')
  const get = (b, path, cookie) => fetch(b + path, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} })
  const list = async (path, cookie) => { const res = await get(base, path, cookie); return { status: res.status, body: await res.json() } }

  // off
  assert.equal((await get(offBase, '/api/trend/snapshots', pm)).status, 404)
  assert.equal((await get(offBase, '/api/trend/export', pm)).status, 404)
  assert.equal((await get(offBase, '/trends', pm)).status, 404)

  // no login
  assert.equal((await get(base, '/api/trend/snapshots')).status, 401)
  assert.equal((await get(base, '/api/trend/export')).status, 401)

  // Project Manager: own organisation, all its pubsets; customer_id from the browser is ignored
  let r = await list('/api/trend/snapshots', pm)
  assert.equal(r.status, 200)
  assert.deepEqual(r.body.snapshots.map(s => s.pubset).sort(), ['Alpha programme', 'Alpha programme', 'Alpha programme (renamed)', 'Member project'],
    'the old-layout snapshot is not listed')
  assert.deepEqual(r.body.projects.map(p => `${p.number} ${p.name}`), ['MEM001 Technology Upgrades', 'PNX001 Technology Upgrades',
    'PNX002 Replace Windows with Linux Mint', 'PNX003 Cloud Document Storage'])
  assert.equal(r.body.tenant, 'TB-A')
  r = await list('/api/trend/snapshots?customer_id=TB-B', pm)
  assert.ok(r.body.snapshots.every(s => s.pubset !== 'Bravo secret'), 'a PM cannot name another organisation')
  r = await list('/api/trend/snapshots?project=pnx001&from=2026-09-01', pm)
  assert.deepEqual(r.body.snapshots.map(s => `${s.reportDate} ${s.pubset}`), ['2026-10-05 Alpha programme (renamed)', '2026-09-28 Alpha programme',
    '2026-09-21 Alpha programme'], 'one Project from any pubset')
  assert.equal(r.body.projects.length, 4, 'the Project picker keeps every Project of the tenant')

  // plain member: only pubsets they own
  r = await list('/api/trend/snapshots', member)
  assert.deepEqual(r.body.snapshots.map(s => s.pubset), ['Member project'])

  // global admin: organisations first, then one at a time
  r = await list('/api/trend/snapshots', staff)
  assert.equal(r.body.all, true)
  assert.deepEqual(r.body.organisations.map(o => o.customerId), ['TB-A', 'TB-B'])
  assert.equal(r.body.snapshots.length, 0)
  r = await list('/api/trend/snapshots?customer_id=TB-B', staff)
  assert.deepEqual(r.body.snapshots.map(s => s.pubset), ['Bravo secret'])
  assert.equal((await get(base, '/api/trend/export', staff)).status, 400, 'a global admin must pick an organisation')

  // every list query to the trend store carried exactly one tenant filter
  for (const q of trendQueries.filter(q => q.includes('fields%5B0%5D=pubset_id') || q.includes('fields[0]=pubset_id'))) {
    const p = new URLSearchParams(q)
    assert.equal([p.get('filters[Customer_id][$eq]'), p.get('filters[owner][$eqi]')].filter(Boolean).length, 1, q)
  }

  // the Excel download: PM ticks two of theirs and slips in Bravo's id - Bravo is ignored, the old layout left out
  const ids = STORE.filter(s => s.pubset_id === 7 || s.pubset_id === 9).map(s => s.documentId).join(',')
  const res = await get(base, `/api/trend/export?ids=${ids}`, pm)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type'), /spreadsheetml/)
  assert.match(res.headers.get('content-disposition'), /Timebars_Trends_TB-A_start_latest\.xlsx/)
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(Buffer.from(await res.arrayBuffer()))
  assert.deepEqual(book.worksheets.map(w => w.name), ['About', 'Bar history', 'Project history', 'Metadata', 'Snapshots'])
  const barsSheet = book.getWorksheet('Bar history')
  const perSnap = STORE[0].bars.length
  assert.equal(barsSheet.rowCount - 1, perSnap * 2, 'two version-4 snapshots of pubset 7')
  const header = barsSheet.getRow(1).values.slice(1)
  assert.deepEqual(header.slice(0, 4), ['report_date', 'project_number', 'label', 'pubset_name'])
  const names = new Set()
  barsSheet.eachRow((row, i) => { if (i > 1) names.add(row.getCell(4).value) })
  assert.deepEqual([...names], ['Alpha programme'], 'nothing of another organisation')
  assert.ok(barsSheet.getRow(2).getCell(1).value instanceof Date, 'report dates are Excel dates')
  assert.equal(book.getWorksheet('Metadata').rowCount - 1, perSnap * 2)
  assert.equal(book.getWorksheet('Snapshots').rowCount - 1, 2)
  const aboutText = []
  book.getWorksheet('About').eachRow(row => aboutText.push(row.values.slice(1).join(' | ')))
  assert.ok(aboutText.some(t => t.startsWith('Organisation | TB-A')))

  // one Project: only its rows, from both pubsets
  const one = await get(base, '/api/trend/export?project=PNX001', pm)
  assert.equal(one.status, 200)
  assert.match(one.headers.get('content-disposition'), /Timebars_Trends_PNX001_/)
  const book1 = new ExcelJS.Workbook()
  await book1.xlsx.load(Buffer.from(await one.arrayBuffer()))
  const proj1 = []
  book1.getWorksheet('Project history').eachRow((row, i) => { if (i > 1) proj1.push(`${row.getCell(2).value} ${row.getCell(4).value}`) })
  assert.deepEqual(proj1, ['PNX001 Alpha programme', 'PNX001 Alpha programme', 'PNX001 Alpha programme (renamed)'])

  // the other organisation's Administrator gets only their own
  const b = await get(base, `/api/trend/export?ids=${STORE[0].documentId}`, badmin)
  assert.equal(b.status, 404, 'an id of another organisation finds nothing')

  // Archive, delete, restore, empty (Jim, 17 Dec 2026)
  const post = async (path, cookie, data) => {
    const res = await fetch(base + path, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    return { status: res.status, body: await res.json() }
  }
  const memberSnap = STORE.find(x => x.pubset_id === 11).documentId
  const memberBars = STORE.find(x => x.pubset_id === 11).bars.length
  const pmSnap = STORE.find(x => x.pubset_id === 7 && x.report_date === '2026-09-21').documentId
  r = await post('/api/trend/archive', member, { ids: [pmSnap], action: 'delete' })
  assert.equal(r.status, 409, 'a member may not delete what someone else captured')
  assert.equal(STORE.some(x => x.documentId === pmSnap), true)
  r = await post('/api/trend/archive', badmin, { ids: [pmSnap], action: 'delete' })
  assert.deepEqual(r.body.refused.map(x => x.why), ['not found'], 'another organisation cannot even see it')
  r = await post('/api/trend/archive', member, { ids: [memberSnap], action: 'delete', reason: 'wrong date' })
  assert.deepEqual(r.body.done, [memberSnap])
  assert.equal(STORE.some(x => x.documentId === memberSnap), false)
  assert.equal(ARCHIVE[0].state, 'deleted')
  assert.equal(ARCHIVE[0].moved_by, 'member@example.com')
  assert.equal((await list('/api/trend/snapshots', member)).body.snapshots.length, 0)
  r = await list('/api/trend/archive?state=deleted', pm)
  assert.equal(r.body.rows.length, 1)
  assert.equal(r.body.rows[0].canAct, false, 'a Project Manager who did not capture it only reads')
  r = await list('/api/trend/archive?state=deleted', member)
  assert.equal(r.body.rows[0].canAct && r.body.rows[0].canRestore, true)
  assert.equal(r.body.rows[0].reason, 'wrong date')
  assert.equal((await list('/api/trend/archive?state=deleted', badmin)).body.rows.length, 0)

  // restore, then delete again and let 8 days pass: no restore, Empty recycle bin removes it
  r = await post('/api/trend/restore', member, { ids: [ARCHIVE[0].documentId] })
  assert.equal(r.body.done.length, 1)
  assert.equal(ARCHIVE.length, 0)
  const back = STORE.find(x => x.pubset_id === 11)
  assert.equal(back.bars.length, memberBars, 'restored whole')
  await post('/api/trend/archive', member, { ids: [back.documentId], action: 'delete' })
  assert.equal((await post('/api/trend/recycle-bin/empty', member, { dryRun: true })).body.count, 0, 'the last 7 days stay')
  ARCHIVE[0].moved_at = new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString()
  r = await post('/api/trend/restore', member, { ids: [ARCHIVE[0].documentId] })
  assert.match(r.body.refused[0].why, /more than 7 days ago/)
  assert.equal((await post('/api/trend/recycle-bin/empty', pm, {})).body.removed, 0, 'a Project Manager empties only what they may act on')
  r = await post('/api/trend/recycle-bin/empty', member, {})
  assert.equal(r.body.removed, 1)
  assert.equal(ARCHIVE.length, 0)

  // archive one of the PM's; the Excel download leaves it out unless Include archived is ticked
  r = await post('/api/trend/archive', pm, { ids: [pmSnap], action: 'archive' })
  assert.deepEqual(r.body.done, [pmSnap])
  const states = async (path) => {
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(Buffer.from(await (await get(base, path, pm)).arrayBuffer()))
    const sh = wb.getWorksheet('Snapshots')
    const col = sh.getRow(1).values.indexOf('snapshot_state')
    const out = []
    sh.eachRow((row, i) => { if (i > 1) out.push(`${row.getCell(8).value?.toISOString?.().slice(0, 10)} ${row.getCell(col).value}`) })
    return out.sort()
  }
  assert.deepEqual(await states('/api/trend/export?project=PNX001'), ['2026-09-28 live', '2026-10-05 live'])
  assert.deepEqual(await states('/api/trend/export?project=PNX001&archived=1'), ['2026-09-21 archived', '2026-09-28 live', '2026-10-05 live'])
  r = await post('/api/trend/restore', pm, { ids: [ARCHIVE[0].documentId] })
  assert.equal(r.body.done.length, 1)

  // the page
  const page = await get(base, '/trends', pm)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /You see every snapshot of your organisation/)
  // SHOTS=<dir>: a screenshot of the page for a person to look at
  if (process.env.SHOTS) {
    const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
    const browser = await chromium.launch()
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const local = base.replace('127.0.0.1', 'localhost')   // __Secure- cookies: localhost counts as a secure origin
    await ctx.addCookies([{ name: COOKIE, value: pm.split('=').slice(1).join('='), domain: 'localhost', path: '/', secure: true, httpOnly: true }])
    const pg = await ctx.newPage()
    await pg.goto(local + '/trends')
    await pg.waitForSelector('td:has-text("Month end")', { timeout: 30000 })
    await pg.locator('tr:has(td:has-text("Month end")) input[type=checkbox]').check()
    await pg.screenshot({ path: `${process.env.SHOTS}/trends-page.png`, fullPage: true })
    await pg.click('[data-testid=delete-ticked]')
    await pg.waitForSelector('[data-testid=move-dialog]')
    await pg.screenshot({ path: `${process.env.SHOTS}/trends-delete-dialog.png` })
    await pg.click('[data-testid=move-confirm]')
    await pg.click('button[role=tab]:has-text("Recycle bin")')
    await pg.waitForSelector('td:has-text("Month end")', { timeout: 30000 })
    await pg.screenshot({ path: `${process.env.SHOTS}/trends-recycle-bin.png`, fullPage: true })
    await browser.close()
  }
  console.log('trend export app: all tests passed')
} finally {
  kill()
  strapi.s.close(); trend.s.close()
}
