// Activity logging in the running app (Plan v2, Jim 3 Dec 2026): /api/ev sends page events for signed-in users
// only, never a browser-made sign-in; the Activity pages read tbactivity with the caller's tenant only, or every
// tenant for GLOBAL_ADMIN. Strapi and tbactivity are stubs.
// Run:  npm run build && npm run test:activity:app
import http from 'node:http'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { encode } from 'next-auth/jwt'

const SECRET = 'test-secret-for-activity-0123456789'
const COOKIE = '__Secure-tbcloud.session-token'
const KEY = 'k'.repeat(32)
const USERS = {
  'jwt-pm': { id: 2, email: 'pm@example.com', username: 'pm', primary_role: 'Project Manager', customer_id: 'TB-A' },
  'jwt-user': { id: 3, email: 'user@example.com', username: 'user', primary_role: 'Team Member', customer_id: 'TB-A' },
  'jwt-pm2': { id: 5, email: 'pm2@example.com', username: 'pm2', primary_role: 'Project Manager', customer_id: 'TB-A', noAddons: true },
  'jwt-staff': { id: 4, email: 'Staff@Timebars.example', username: 'staff', primary_role: 'Team Member', customer_id: 'TB-Z' },
}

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

const ingested = []
const reads = []
const clears = []
let addonList = { check: 'ok', error: null, organisations: 2 }
const activity = await listen((req, r) => {
  if (req.headers['x-activity-key'] !== KEY) return json(r, 401, { error: 'bad key' })
  const url = new URL(req.url, 'http://x')
  if (req.method === 'POST' && url.pathname === '/ingest') {
    let b = ''
    req.on('data', c => { b += c })
    req.on('end', () => { const { events } = JSON.parse(b); ingested.push(...events); json(r, 202, { stored: events.length }) })
    return
  }
  if (req.method === 'POST' && url.pathname === '/clear') {
    let b = ''
    req.on('data', c => { b += c })
    req.on('end', () => { clears.push(JSON.parse(b)); json(r, 200, { deleted: 7 }) })
    return
  }
  if (url.pathname === '/status') return json(r, 200, { addon_list: addonList })
  if (url.pathname === '/read/export') {
    reads.push(url)
    return json(r, 200, { rows: [{ ts: '2026-12-03T15:00:00Z', app: 'cloud', event: 'page_view', email: 'pm@example.com', customer_id: 'TB-A', path: '/help', props: { fn: 'x' } }] })
  }
  if (url.pathname.startsWith('/read/')) { reads.push(url); return json(r, 200, { rows: [] }) }
  json(r, 404, {})
})

const port = 3293
const env = { ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1', AUTH_SECRET: SECRET,
  CLOUD_API_URL: `http://127.0.0.1:${strapi.port}/api`, STRAPI_URL: `http://127.0.0.1:${strapi.port}/api`,
  ACTIVITY_URL: `http://127.0.0.1:${activity.port}`, ACTIVITY_INGEST_KEY: KEY, GLOBAL_ADMIN: 'other@x.y,staff@timebars.example' }
const app = spawn('npx', ['next', 'start', '-p', String(port), '-H', '127.0.0.1'], { env, stdio: 'ignore', detached: true })
const base = `http://127.0.0.1:${port}`
for (let i = 0; i < 60; i++) {
  try { await fetch(base + '/robots.txt'); break } catch { await new Promise(r => setTimeout(r, 500)) }
}

const cookieFor = async jwt => `${COOKIE}=${await encode({
  token: { id: USERS[jwt].id, email: USERS[jwt].email, name: USERS[jwt].username, jwt,
    primary_role: USERS[jwt].primary_role, customer_id: USERS[jwt].customer_id },
  secret: SECRET, salt: COOKIE })}`
const pm = await cookieFor('jwt-pm')
const user = await cookieFor('jwt-user')
const staff = await cookieFor('jwt-staff')
const pm2 = await cookieFor('jwt-pm2')
const get = (path, cookie) => fetch(base + path, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} })
const ev = (body, cookie) => fetch(base + '/api/ev', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) })
const wait = () => new Promise(r => setTimeout(r, 300))

try {
  // /api/ev: nothing without a login
  assert.equal((await ev({ events: [{ event: 'page_view', path: '/help' }] })).status, 204)
  await wait()
  assert.equal(ingested.length, 0)

  // signed in: page events pass with the session's user; a browser-made login or account_created is dropped
  assert.equal((await ev({ events: [
    { event: 'page_view', path: '/dashboard?x=1', user: { email: 'forged@x.y' } },
    { event: 'page_time', path: '/dashboard', duration_ms: 5000 },
    { event: 'login' }, { event: 'account_created' },
  ] }, pm)).status, 204)
  await wait()
  assert.deepEqual(ingested.map(e => e.event), ['page_view', 'page_time'])
  assert.ok(ingested.every(e => e.app === 'cloud' && e.user.email === 'pm@example.com' && e.user.customer_id === 'TB-A' && e.user.user_id === '2'))

  // reads: PM -> own tenant only, whatever the browser asks for
  let res = await get('/api/activity/events?scope=all&customer_id=TB-B&event=login', pm)
  assert.equal(res.status, 200)
  let q = reads.at(-1).searchParams
  assert.equal(q.get('customer_id'), 'TB-A')
  assert.equal(q.get('scope'), null)
  assert.equal(q.get('event'), 'login')

  // GLOBAL_ADMIN (any role) -> every tenant, optional customer filter
  res = await get('/api/activity/accounts?customer_id=TB-B', staff)
  assert.equal(res.status, 200)
  assert.equal((await res.json()).all, true)
  q = reads.at(-1).searchParams
  assert.equal(q.get('scope'), 'all')
  assert.equal(q.get('customer_id'), 'TB-B')

  // anyone else: refused, page redirects, no menu
  assert.equal((await get('/api/activity/events', user)).status, 403)
  assert.equal((await get('/api/activity/nope', pm)).status, 404)
  assert.equal((await get('/api/activity/events')).status, 401)
  const page = await get('/admin/activity', user)
  assert.equal(page.status, 307)
  const pmPage = await get('/admin/activity', pm)
  assert.equal(pmPage.status, 200)
  const html = await pmPage.text()
  assert.match(html, /You see your own organisation/)
  assert.match(await (await get('/admin/activity', staff)).text(), /You see every organisation/)
  // staff see whether anything is recorded at all; a customer never sees that line
  assert.match(await (await get('/admin/activity', staff)).text(), /Recording is on for 2 organisations/)
  addonList = { check: 'failed', error: 'Strapi /orders answered 403 (give the read token Order: find)' }
  assert.match(await (await get('/admin/activity', staff)).text(), /Nothing is being recorded, for any organisation/)
  assert.doesNotMatch(await (await get('/admin/activity', pm)).text(), /Nothing is being recorded/)
  // a PM whose orders have no Activity Logging add-on gets the add-on page instead
  assert.match(await (await get('/admin/activity', pm2)).text(), /Activity Logging<!-- --> is an add-on|Activity Logging is an add-on/)
  // Excel download: a PM gets an .xlsx of their own tenant only
  res = await get('/api/activity/export?from=2026-12-03T05:00:00.000Z&to=2026-12-04T05:00:00.000Z&fromDay=2026-12-03&toDay=2026-12-03&customer_id=TB-B', pm)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type'), /spreadsheetml/)
  assert.match(res.headers.get('content-disposition'), /activity_TB-A_2026-12-03_2026-12-03\.xlsx/)
  const xlsx = Buffer.from(await res.arrayBuffer())
  assert.equal(xlsx.subarray(0, 2).toString(), 'PK')
  q = reads.at(-1).searchParams
  assert.equal(q.get('customer_id'), 'TB-A')
  assert.equal(q.get('scope'), null)
  assert.equal(q.get('from'), '2026-12-03T05:00:00.000Z')
  res = await get('/api/activity/export?customer_id=TB-B', staff)
  assert.equal(res.status, 200)
  assert.equal(reads.at(-1).searchParams.get('scope'), 'all')
  assert.equal((await get('/api/activity/export', user)).status, 403)

  // clear: GLOBAL_ADMIN only
  const clear = (body, cookie) => fetch(base + '/api/activity/clear', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: JSON.stringify(body) })
  assert.equal((await clear({ all: true }, pm)).status, 403)
  assert.equal(clears.length, 0)
  assert.equal((await clear({}, staff)).status, 400)
  assert.deepEqual(await (await clear({ customerId: 'TB-B' }, staff)).json(), { deleted: 7, customerId: 'TB-B' })
  assert.deepEqual(await (await clear({ all: true }, staff)).json(), { deleted: 7, customerId: null })
  assert.deepEqual(clears, [{ customer_id: 'TB-B' }, { scope: 'all' }])
  console.log('activity app test: OK')
} finally {
  try { process.kill(-app.pid) } catch {}
  strapi.s.close(); activity.s.close()
}
process.exit(0)
