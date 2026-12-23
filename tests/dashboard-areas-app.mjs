// Dashboard menus and pages by product, in the running app (Strapi stubbed).
// Run:  npm run build && npm run test:areas:app   (SHOTS=<dir> also saves screenshots, needs Playwright)
import http from 'node:http'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { encode } from 'next-auth/jwt'

const SECRET = 'test-secret-for-dashboard-areas-0123456789'
const COOKIE = '__Secure-tbcloud.session-token'
const LICENCES = { ab: ['ABT02'], tb: ['TBT02'], cb: ['CBT02'], abtb: ['ABT02', 'TBT03'], none: [], staff: [] }
const EXPECT = { ab: [], tb: ['Resource'], cb: ['Resource', 'PPM'], abtb: ['Resource'], none: [], staff: ['Resource', 'PPM'] }
const email = who => `${who}@example.com`

const json = (r, code, body) => { r.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); r.end(JSON.stringify(body)) }
const strapi = http.createServer((req, r) => {
  if (req.method === 'OPTIONS') return json(r, 200, {})
  const who = (req.headers.authorization || '').replace('Bearer jwt-', '')
  if (!LICENCES[who]) return json(r, 401, {})
  if (req.url.startsWith('/api/orders')) {
    assert.equal(new URL(req.url, 'http://x').searchParams.get('filters[owner][$eq]'), email(who))
    return json(r, 200, { data: LICENCES[who].map((code, i) => ({ id: i + 1, attributes: { active_status: true, expires_on: '31-Dec-2099',
      product: { data: { attributes: { product_code: code } } } } })) })
  }
  if (req.url.startsWith('/api/users')) return json(r, 200, [{ id: 1, email: email(who) }])
  json(r, 200, { data: [] })
})
await new Promise(res => strapi.listen(0, '127.0.0.1', res))

const PORT = 3296
const base = `http://127.0.0.1:${PORT}`
const api = `http://127.0.0.1:${strapi.address().port}/api`
const app = spawn('npx', ['next', 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
  env: { ...process.env, AUTH_SECRET: SECRET, AUTH_TRUST_HOST: 'true', CLOUD_API_URL: api, STRAPI_URL: api, GLOBAL_ADMIN: email('staff') },
  stdio: 'ignore', detached: true,
})
const cookie = async who => await encode({ token: { id: 1, email: email(who), name: who, jwt: `jwt-${who}`, primary_role: 'Team Member' }, secret: SECRET, salt: COOKIE })

try {
  for (let i = 0; ; i++) { try { await fetch(`${base}/robots.txt`); break } catch { if (i > 60) throw new Error('app did not start'); await new Promise(r => setTimeout(r, 500)) } }
  const get = async (who, path) => {
    const res = await fetch(base + path, { redirect: 'manual', headers: { Cookie: `${COOKIE}=${await cookie(who)}` } })
    assert.equal(res.status, 200, `${who} ${path}`)
    return res.text()
  }
  const BLOCKED = 'Not part of your licence'
  for (const who of Object.keys(LICENCES)) {
    const html = await get(who, '/dashboard/reports')
    const menus = [...html.matchAll(/<button[^>]*rounded-lg[^>]*><span>([^<]+)<\/span>/g)].map(m => m[1])
    assert.deepEqual(menus, ['Project', 'Task', ...['Resource'].filter(x => EXPECT[who].includes(x)), 'Agile', ...['PPM'].filter(x => EXPECT[who].includes(x)), 'Pubsets'], who)
    const res = EXPECT[who].includes('Resource'), ppm = EXPECT[who].includes('PPM')
    assert.equal(html.includes('href="/dashboard/reports/capacity-demand"'), res, `${who} resource cards`)
    assert.equal(html.includes('href="/dashboard/reports/what-if"'), ppm, `${who} PPM cards`)
    assert.ok(html.includes('href="/dashboard/reports/executive-summary"'), `${who} keeps the Executive Summary`)
    // typed address or bookmark
    const pages = await Promise.all(['/dashboard/reports/capacity-demand', '/dashboard/reports/what-if', '/dashboard/facilities', '/dashboard/visualizations/burndown'].map(p => get(who, p)))
    assert.deepEqual(pages.map(p => p.includes(BLOCKED)), [!res, !ppm, false, false], `${who} pages`)
  }
  if (process.env.SHOTS) {
    const { chromium } = createRequire(import.meta.url)('playwright')
    const b = await chromium.launch()
    for (const who of ['ab', 'tb', 'cb']) {
      const c = await b.newContext({ viewport: { width: 1280, height: 420 }, deviceScaleFactor: 2, extraHTTPHeaders: { Cookie: `${COOKIE}=${await cookie(who)}` } })
      const p = await c.newPage()
      await p.goto(`${base}/dashboard/facilities`)
      await p.getByRole('button', { name: 'Task' }).click()
      await p.screenshot({ path: `${process.env.SHOTS}/menu-${who}.png` })
    }
    await b.close()
  }
  console.log('dashboard-areas-app: all tests passed')
} finally {
  try { process.kill(-app.pid) } catch {}
  strapi.close()
}
