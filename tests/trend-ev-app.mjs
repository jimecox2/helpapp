// The Earned Value report in the running app: /api/trend/ev (JSON and Excel) and /trends/ev.
// One tenant only; the licence picks the product (Timebars hours + cost, Costbars cost + hours, Agilebars hours).
// Run:  npm run build && npm run test:trend:app   (main Strapi and trend Strapi are stubs)
import http from 'node:http'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import ExcelJS from 'exceljs'
import { encode } from 'next-auth/jwt'

const SECRET = 'test-secret-for-trend-ev-0123456789'
const COOKIE = '__Secure-tbcloud.session-token'
const USERS = {
  'jwt-pm': { id: 2, email: 'pm@example.com', username: 'pm', primary_role: 'Project Manager', customer_id: 'TB-A', licences: ['TBT03'] },
  'jwt-ab': { id: 3, email: 'ab@example.com', username: 'ab', primary_role: 'Administrator', customer_id: 'TB-A', licences: ['ABT02'] },
  'jwt-badmin': { id: 4, email: 'boss@b.example', username: 'boss', primary_role: 'Administrator', customer_id: 'TB-B', licences: ['CBT03'] },
  'jwt-staff': { id: 5, email: 'staff@timebars.example', username: 'staff', primary_role: 'Team Member', customer_id: 'TB-Z', licences: [] },
}

// Project P: two Tasks of 10 work days and 100 h / 10 000 each (tests/trend-ev.mjs has the hand calculation)
const bar = (o) => ({ tb_type: 'Task', level_no: 4, percent_complete: 0, actual_hours: 0, actual_cost: 0, ...o })
// The Project row carries the rolled-up figures (EV = BAC x its %, AC its actuals); the Tasks shape the PV curve.
const bars = (pct1, ah1, pct2, ah2, bl = {}) => [
  bar({ tb_id: 'P', bar_name: 'Project P', tb_type: 'Project', level_no: 2, hierarchy_id: '01.01.00.00.00', forecast_finish: '2026-02-20',
    baseline_start: '2026-01-05', baseline_finish: '2026-01-30', baseline_hours: 200, baseline_cost: 20000,
    percent_complete: (pct1 + pct2) / 2, actual_hours: ah1 + ah2, actual_cost: (ah1 + ah2) * 100, ...bl }),
  bar({ tb_id: 'T1', bar_name: 'Design', hierarchy_id: '01.01.01.00.00', baseline_start: '2026-01-05', baseline_finish: '2026-01-16',
    baseline_hours: 100, baseline_cost: 10000, percent_complete: pct1, actual_hours: ah1, actual_cost: ah1 * 100 }),
  bar({ tb_id: 'T2', bar_name: 'Build', hierarchy_id: '01.01.02.00.00', baseline_start: '2026-01-19', baseline_finish: '2026-01-30',
    baseline_hours: 100, baseline_cost: 10000, percent_complete: pct2, actual_hours: ah2, actual_cost: ah2 * 100 }),
  bar({ tb_id: 'Q', bar_name: 'Project Q', tb_type: 'Project', level_no: 2, hierarchy_id: '01.02.00.00.00' }),
]
const projects = [{ tb_id: 'P', project_name: 'Project P', project_number: 'PRJ-1' }, { tb_id: 'Q', project_name: 'Project Q', project_number: '' }]
// field version 3: the Project's baseline history after a formal change on 28-Jan (BAC 320 h, finish 13-Feb)
const history = [
  { slot: 1, taken_on: '2026-01-28', taken_by: 'pm@example.com', note: 'CR-14 approved', start: '2026-01-05', finish: '2026-02-13', hours: 320, cost: 32000 },
  { slot: 2, taken_on: '2026-01-02', taken_by: 'pm@example.com', note: 'Original plan', start: '2026-01-05', finish: '2026-01-30', hours: 200, cost: 20000 },
]
const projectsV3 = [{ ...projects[0], baseline_taken_on: '2026-01-28', baseline_taken_by: 'pm@example.com', baseline_note: 'CR-14 approved', baselines: history }, projects[1]]
let n = 0
const snap = (pubset, report_date, b, extra = {}) => ({
  documentId: `ev${String(++n).padStart(10, '0')}`, pubset_id: pubset.id, pubset_name: pubset.name, source_product: pubset.product,
  owner: pubset.owner, Customer_id: pubset.cid, report_date, label: '', captured_at: `${report_date}T12:00:00.000Z`, captured_by: pubset.owner,
  includes_allocations: false, bar_count: b.length, field_version: 2, bars: b, metadata: [], projects, ...extra,
})
const A7 = { id: 7, name: 'Alpha programme', product: 'Timebars', owner: 'pm@example.com', cid: 'TB-A' }
const B9 = { id: 9, name: 'Bravo secret', product: 'Costbars', owner: 'boss@b.example', cid: 'TB-B' }
const STORE = [
  snap(A7, '2026-01-16', bars(50, 60, 0, 0), { label: 'Week 2' }),
  snap(A7, '2026-01-23', bars(100, 110, 20, 25)),
  snap(A7, '2026-01-09', bars(10, 10, 0, 0), { field_version: 1 }),
  snap(A7, '2026-01-30', bars(100, 110, 0, 60, { baseline_finish: '2026-02-13', baseline_hours: 320, baseline_cost: 32000 }).map(b =>
    (b.tb_id === 'T2' ? { ...b, baseline_finish: '2026-02-13', baseline_hours: 220 } : b)), { field_version: 3, projects: projectsV3 }),
  snap(B9, '2026-01-16', bars(100, 90, 10, 8)),
]

const listen = (handler) => new Promise(res => { const s = http.createServer(handler).listen(0, '127.0.0.1', () => res({ s, port: s.address().port })) })
const json = (r, code, body) => { r.statusCode = code; r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)) }

const strapi = await listen((req, r) => {
  const who = USERS[(req.headers.authorization || '').replace('Bearer ', '')]
  if (!who) return json(r, 401, { error: 'no login' })
  const path = req.url.replace(/^\/api/, '')
  if (path.startsWith('/users/me')) return json(r, 200, who)
  if (path.startsWith('/orders')) {
    const owner = new URL(req.url, 'http://x').searchParams.get('filters[owner][$eq]')
    assert.equal(owner, who.email, 'licences are read for the caller only')
    return json(r, 200, { data: who.licences.map((code, i) => ({ id: i + 1, attributes: { active_status: true, expires_on: '31-Dec-2099',
      product: { data: { attributes: { product_code: code } } } } })) })
  }
  json(r, 404, {})
})

const trend = await listen((req, r) => {
  if (req.headers.authorization !== 'Bearer trend-token') return json(r, 401, { error: { message: 'bad token' } })
  const url = new URL(req.url, 'http://x')
  const q = url.searchParams
  const one = /^\/api\/trend-snapshots\/([^/]+)$/.exec(url.pathname)
  if (one) {
    const row = STORE.find(x => x.documentId === one[1])
    return row ? json(r, 200, { data: row }) : json(r, 404, { data: null, error: { status: 404, message: 'Not Found' } })
  }
  let rows = STORE.slice()
  if (q.get('filters[Customer_id][$eq]')) rows = rows.filter(x => x.Customer_id === q.get('filters[Customer_id][$eq]'))
  if (q.get('filters[owner][$eqi]')) rows = rows.filter(x => x.owner.toLowerCase() === q.get('filters[owner][$eqi]').toLowerCase())
  if (q.get('filters[pubset_id][$eq]')) rows = rows.filter(x => x.pubset_id === Number(q.get('filters[pubset_id][$eq]')))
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

const off = start(3297, { TREND_ENABLED: 'false' })
const on = start(3298, { TREND_ENABLED: 'true' })
const offBase = 'http://127.0.0.1:3297'
const base = 'http://127.0.0.1:3298'
const kill = () => { for (const p of [off, on]) try { process.kill(-p.pid) } catch {} }

try {
  await ready(offBase)
  await ready(base)
  const pm = await cookieFor('jwt-pm')
  const ab = await cookieFor('jwt-ab')
  const badmin = await cookieFor('jwt-badmin')
  const staff = await cookieFor('jwt-staff')
  const get = (b, path, cookie) => fetch(b + path, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} })
  const ev = async (path, cookie) => { const res = await get(base, path, cookie); return { status: res.status, body: await res.json() } }

  assert.equal((await get(offBase, '/api/trend/ev?pubset=7', pm)).status, 404)
  assert.equal((await get(offBase, '/trends/ev', pm)).status, 404)
  assert.equal((await get(base, '/api/trend/ev?pubset=7')).status, 401)
  assert.equal((await ev('/api/trend/ev', pm)).status, 400, 'a pubset is needed')

  // Timebars licence: hours first, then cost; the version-1 snapshot is left out
  let r = await ev('/api/trend/ev?pubset=7', pm)
  assert.equal(r.status, 200)
  assert.equal(r.body.product, 'Timebars')
  assert.deepEqual(r.body.units, ['hours', 'cost'])
  assert.equal(r.body.snapshots, 3, 'versions 2 and 3 are read, version 1 is not')
  assert.deepEqual(r.body.projects.map(p => p.id), ['P', 'Q'])
  assert.equal(r.body.project.id, 'P')
  const h = r.body.series.hours
  assert.deepEqual(h.rows.map(x => x.reportDate), ['2026-01-16', '2026-01-23', '2026-01-30'])
  assert.equal(h.rows[0].ev, 50); assert.equal(h.rows[0].spit, 0.5); assert.equal(h.rows[0].projectedFinish, '2026-02-27')
  assert.equal(h.rows[1].svt, -3)
  // the formal change: the last row is measured against the new baseline
  assert.equal(h.latest.reportDate, '2026-01-30'); assert.equal(h.latest.bac, 320); assert.equal(h.latest.ev, 160)
  assert.equal(h.latest.rebaselined, true); assert.equal(h.latest.bacChange, 120)
  assert.equal(h.changes.length, 1); assert.equal(h.changes[0].date, '2026-01-28'); assert.equal(h.changes[0].note, 'CR-14 approved')
  assert.equal(h.earlierCurves.length, 1); assert.deepEqual(h.history.map(x => x.slot), [1, 2])
  assert.match(h.summary, /Re-baselined 1 time \(latest 28-Jan-2026\): BAC \+120 h, finish \+10 work days/)
  assert.equal(r.body.series.cost.latest.bac, 32000)
  assert.ok(r.body.runAt)

  // Project Q has no baseline
  r = await ev('/api/trend/ev?pubset=7&project=Q', pm)
  assert.equal(r.body.project.id, 'Q'); assert.equal(r.body.series.hours.noBaseline, true)

  // never another organisation
  assert.equal((await ev('/api/trend/ev?pubset=9', pm)).status, 404)
  assert.equal((await ev('/api/trend/ev?pubset=9&customer_id=TB-B', pm)).status, 404)
  assert.equal((await ev('/api/trend/ev?pubset=7', badmin)).status, 404)

  // Costbars licence: cost first
  r = await ev('/api/trend/ev?pubset=9', badmin)
  assert.equal(r.body.product, 'Costbars'); assert.deepEqual(r.body.units, ['cost', 'hours'])
  // Agilebars licence: hours only
  r = await ev('/api/trend/ev?pubset=7', ab)
  assert.equal(r.body.product, 'Agilebars'); assert.deepEqual(r.body.units, ['hours']); assert.equal(r.body.series.cost, undefined)
  // staff, no licence: an organisation first, then the pubset's own product
  assert.equal((await ev('/api/trend/ev?pubset=9', staff)).status, 400)
  r = await ev('/api/trend/ev?pubset=9&customer_id=TB-B', staff)
  assert.equal(r.status, 200); assert.equal(r.body.product, 'Costbars')

  // Excel
  const res = await get(base, '/api/trend/ev?pubset=7&project=P&unit=cost&format=xlsx', pm)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-disposition'), /Timebars_EV_Alpha_programme_Project_P_/)
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(Buffer.from(await res.arrayBuffer()))
  assert.deepEqual(book.worksheets.map(w => w.name), ['Earned Value', 'Baselines', 'About'])
  const sh = book.getWorksheet('Earned Value')
  assert.equal(sh.rowCount, 4)
  const bsh = []
  book.getWorksheet('Baselines').eachRow(row => bsh.push(row.values.slice(1).join(' | ')))
  assert.ok(bsh.some(t => /Baseline in effect \(BL01\).*CR-14 approved/.test(t)), bsh.join('\n'))
  assert.equal(sh.getRow(1).getCell(1).value, 'Report Date')
  assert.ok(sh.getRow(2).getCell(1).value instanceof Date)
  const pvCol = sh.getRow(1).values.indexOf('PV')
  assert.equal(sh.getRow(2).getCell(pvCol).value, 10000, 'PV in cost')
  const spiCol = sh.getRow(1).values.indexOf('SPI')
  assert.equal(sh.getRow(2).getCell(spiCol).fill.fgColor.argb, 'FFEF4444', 'SPI 0.50 is Red')
  const about = []
  book.getWorksheet('About').eachRow(row => about.push(row.values.slice(1).join(' | ')))
  assert.ok(about.some(t => t.startsWith('Unit | Cost')))
  assert.ok(about.some(t => t.startsWith('Report Date | The status date')))

  // the page
  const page = await get(base, '/trends/ev', pm)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /Earned Value/)

  if (process.env.SHOTS) {
    const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
    const browser = await chromium.launch()
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const local = base.replace('127.0.0.1', 'localhost')
    await ctx.addCookies([{ name: COOKIE, value: pm.split('=').slice(1).join('='), domain: 'localhost', path: '/', secure: true, httpOnly: true }])
    const pg = await ctx.newPage()
    await pg.goto(local + '/trends/ev')
    await pg.waitForSelector('option:has-text("Alpha programme")', { state: 'attached', timeout: 30000 })
    await pg.selectOption('select:near(:text("Pubset"))', '7')
    await pg.waitForSelector('[data-testid=ev-chart] .recharts-line', { timeout: 30000 })
    await pg.screenshot({ path: `${process.env.SHOTS}/trends-ev.png`, fullPage: true })
    await browser.close()
  }
  console.log('trend ev app: all tests passed')
} finally {
  kill()
  strapi.s.close(); trend.s.close()
}
