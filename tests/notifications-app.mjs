// Project Alerts in the running app: who sees Notification Setup, who may send tests, and Auto Alert on publish.
// Run:  npm run build && npm run test:notifications:app   (Strapi is a stub, no provider keys: nothing leaves the box)
import http from 'node:http'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { encode } from 'next-auth/jwt'

const SECRET = 'test-secret-for-notifications-0123'
const COOKIE = '__Secure-tbcloud.session-token'
const USERS = {
  'jwt-admin': { id: 1, email: 'admin@example.com', username: 'admin', primary_role: 'Administrator' },
  'jwt-pm': { id: 2, email: 'pm@example.com', username: 'pm', primary_role: 'Project Manager' },
}
let autoAlert = false
const red = { tbType: 'Project', tbMDStatus: 'In progress', tbName: 'ERP Upgrade', tbID: 'P1', tbHierarchyOrder: 1,
  tbMDHealthOverall: 'Red', tbMDSeniorLevelCommitment: 'Full', tbMDPriorityStrategic: 90, tbCost: 500000,
  tbMDEscalationLevel: 'Executives' }
const product = { data: { id: 1, attributes: { name: 'Costbars Tier 3', product_code: 'CBT03' } } }
const alert = { manager_name: 'Dana', manager_phone: '+14165550199', manager_email: 'dana@example.com',
  primary_channel: 'push', secondary_channel: null, is_active: true, timezone: 'America/New_York',
  business_hours_only: false, weekend_notifications: true, overall_health_threshold: 'Red', strategic_value_threshold: 50,
  order: { data: { id: 5, attributes: { owner: 'admin@example.com', product } } } }

const strapi = await new Promise(res => {
  const s = http.createServer((req, r) => {
    const url = new URL(req.url, 'http://x')
    const p = url.pathname.replace(/^\/api/, '')
    const who = USERS[(req.headers.authorization || '').replace('Bearer ', '')]
    const send = (code, body) => { r.statusCode = code; r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)) }
    if (!who) return send(401, { error: 'no login' })
    if (p === '/users/me') return send(200, who)
    if (p === '/orders') return send(200, { data: [{ id: 5, attributes: { owner: who.email, total: 0, active_status: true, addon_alerts: true, expires_on: '01-Jan-2030', createdAt: '2026-01-01', product } }] })
    if (p === '/notifications') return send(200, { data: [{ id: 9, attributes: alert }] })
    if (p === '/notifications/9') return send(200, { data: { id: 9, attributes: alert } })
    if (p === '/timebars' && url.searchParams.get('filters[id][$eq]')) return send(200, { data: [{ id: 7, attributes: {} }] })
    if (p === '/timebars/7') return send(200, { data: { id: 7, attributes: { name: 'Portfolio A', owner: who.email, auto_alert: autoAlert, tbmdjoined: [red] } } })
    if (p === '/timebars') return send(200, { data: [{ id: 7, attributes: { tb: [red], tbmdjoined: [red] } }] })
    if (req.method === 'PUT') return send(200, { data: { id: 9, attributes: {} } })
    send(404, { error: `no stub for ${req.method} ${p}` })
  }).listen(0, '127.0.0.1', () => res({ s, port: s.address().port }))
})

const port = 3292
const env = { ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1', AUTH_SECRET: SECRET,
  CLOUD_API_URL: `http://127.0.0.1:${strapi.port}/api`, STRAPI_URL: `http://127.0.0.1:${strapi.port}/api` }
for (const k of ['BREVO_API_KEY', 'BREVO_SMS_SENDER', 'NOTIFICATION_EMAIL_FROM', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN',
  'TWILIO_PHONE_NUMBER', 'PUSHOVER_APP_TOKEN', 'PUSHOVER_USER_KEY']) delete env[k]
const app = spawn('npx', ['next', 'start', '-p', String(port), '-H', '127.0.0.1'], { env, stdio: 'ignore', detached: true })
const base = `http://127.0.0.1:${port}`
for (let i = 0; i < 60; i++) {
  try { await fetch(base + '/robots.txt'); break } catch { await new Promise(r => setTimeout(r, 500)) }
}

const cookieFor = async jwt => `${COOKIE}=${await encode({
  token: { email: USERS[jwt].email, name: USERS[jwt].username, jwt, primary_role: USERS[jwt].primary_role },
  secret: SECRET, salt: COOKIE })}`
const admin = await cookieFor('jwt-admin')
const pm = await cookieFor('jwt-pm')
const get = (path, cookie) => fetch(base + path, { redirect: 'manual', headers: { Cookie: cookie } })
const post = (path, body, headers) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })

try {
  // Setup page: Administrators only. Project Alerts: everyone, without the setup link for a PM.
  const pmSetup = await get('/admin/notifications/setup', pm)
  assert.equal(pmSetup.status, 307)
  assert.match(pmSetup.headers.get('location'), /\/admin\/notifications$/)
  const adminSetup = await get('/admin/notifications/setup', admin)
  assert.equal(adminSetup.status, 200)
  const setupHtml = await adminSetup.text()
  assert.match(setupHtml, /Notification Setup \(IT\)/)
  assert.match(setupHtml, /BREVO_API_KEY/)
  assert.match(setupHtml, /missing/)
  assert.match(setupHtml, /Dana/)
  const pmAlerts = await get('/admin/notifications', pm)
  assert.equal(pmAlerts.status, 200)
  const alertsHtml = await pmAlerts.text()
  assert.match(alertsHtml, /Project Alerts/)
  assert.match(alertsHtml, /No way to send alerts is set up yet/)
  assert.doesNotMatch(alertsHtml, /href="\/admin\/notifications\/setup"/)
  assert.match(await (await get('/admin/notifications', admin)).text(), /href="\/admin\/notifications\/setup"/)
  assert.match((await get('/admin/testnotifications', admin)).headers.get('location') || '', /\/admin\/notifications\/setup$/)

  // Tests are for Administrators. No keys on this server: the channel is skipped, nothing is sent.
  assert.equal((await post('/api/notifications/test', { channel: 'sms', to: '+14165550199' }, { Cookie: pm })).status, 403)
  const t = await post('/api/notifications/test', { channel: 'sms', to: '+14165550199' }, { Cookie: admin })
  assert.equal(t.status, 200)
  const tb = await t.json()
  assert.equal(tb.ok, false)
  assert.match(tb.error, /not set up/)
  assert.equal((await post('/api/notifications/send', { notificationId: 9, test: true }, { Cookie: pm })).status, 403)
  const st = await (await post('/api/notifications/send', { notificationId: 9, test: true }, { Cookie: admin })).json()
  assert.equal(st.test, true)
  assert.deepEqual(st.results.map(r => [r.channel, r.status]), [['push', 'skipped']])
  assert.equal((await post('/api/notifications/send', { notificationId: 9 }, {})).status, 401)

  // Auto Alert from the app (/ai/publish-alert): off = skipped; on = the pubset is checked and Dana is flagged.
  const pa = body => post('/api/ai/publish-alert', body, { Authorization: 'Bearer jwt-pm' })
  assert.equal((await post('/api/ai/publish-alert', { pubsetId: 7 }, {})).status, 401)
  autoAlert = false
  assert.equal((await (await pa({ pubsetId: 7 })).json()).reason, 'auto_alert_off')
  autoAlert = true
  const on = await (await pa({ pubsetId: 7 })).json()
  assert.equal(on.flaggedProjects, 1, JSON.stringify(on))
  assert.equal(on.status, 'failed')
  assert.match(on.message, /no alert could be delivered/)
  // No channel keys on this test server: Dana's Pushover is skipped, so her alert counts as not delivered.
  assert.deepEqual(on.results.map(r => [r.manager, r.status, r.delivery?.[0]?.status]), [['Dana', 'failed', 'skipped']])
  // SHOTS=<folder>: also save screenshots of both pages (for a look, not a check).
  if (process.env.SHOTS) {
    const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
    const browser = await chromium.launch()
    for (const [name, cookie, path] of [['alerts-pm', pm, '/admin/notifications'], ['setup-admin', admin, '/admin/notifications/setup']]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
      const [k, v] = cookie.split(/=(.*)/s)
      await ctx.addCookies([{ name: k, value: v, domain: '127.0.0.1', path: '/', secure: true }])
      const page = await ctx.newPage()
      await page.goto(base + path)
      await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true })
      await ctx.close()
    }
    await browser.close()
  }
  console.log('notifications app: all checks passed', on.status, on.message)
} finally {
  process.kill(-app.pid)
  strapi.s.close()
}
