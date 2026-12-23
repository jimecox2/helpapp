// The reports copied from tbrun, in the running app with one connected pubset and with a source that combines
// two pubsets (Strapi stubbed, the data is made up).
// Run:  npm run build && NODE_PATH=$(npm root -g) npm run test:reports:app   (needs Playwright; SHOTS=<dir> saves screenshots)
import http from 'node:http'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { encode } from 'next-auth/jwt'
import { panel, softwarePlan, plantPlan, combine, softwareAllocations, plantAllocations, pool, costbarsPlan } from './fixtures/reportPlans.mjs'

const SECRET = 'test-secret-for-dashboard-reports-0123456789'
const COOKIE = '__Secure-tbcloud.session-token'
const email = who => `${who}@example.com`

const chart = { tbChartID: 'A4:2026-12-16', tbChartTbId: 'P1', tbChartProjName: 'Website', reportDate: '2026-12-16',
  tbChartLabels: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21'], tbChartDataset1: [80, 64, 48, 32, 16, 0], tbChartDataset2: [96, 84, 70, 45, 20, 0] }
const software = [...softwarePlan(), ...softwareAllocations()]
const plant = [...plantPlan(), ...plantAllocations()]
const pubset = { id: 7, attributes: { name: 'Software plan', owner: email('solo'), isActive: true, source_product: 'Timebars', updatedAt: '2026-12-20T12:00:00.000Z',
  tbmdjoined: software, tbcharts: [chart], tbresources: pool(), tbadminpanel: panel('16-Dec-2026', '25-Dec-2026') } }
const catalogue = [
  { id: 7, name: 'Software plan', source_product: 'Timebars', report_date: '16-Dec-2026', holidays: ['25-Dec-2026'] },
  { id: 31, name: 'Plant upgrade', source_product: 'Costbars', report_date: '30-Nov-2026', holidays: [] },
]
const combined = (who, tbdocuments) => ({ id: 1, attributes: { name: 'Both plans', owner: email(who), isActive: true, published_date: '2026-12-20T15:00:00.000Z',
  createdAt: '2026-12-20T15:00:00.000Z', tbmdjoined: combine([7, software], [31, plant]), tbcharts: [{ ...chart, tbChartPubsetId: 7 }], tbresources: pool(), tbdocuments } })
const ppm = { id: 2, attributes: { name: 'All investments', owner: email('ppm'), isActive: true, published_date: '2026-12-20T15:00:00.000Z', tbresources: pool(),
  tbmdjoined: combine([5, costbarsPlan()], [31, plant]), tbdocuments: [{ id: 5, name: 'Investments', source_product: 'Costbars', report_date: '14-Dec-2026' }, catalogue[1]] } }
const SOURCES = { ppm: [ppm],  solo: [], both: [combined('both', catalogue)], old: [combined('old', catalogue.map(({ id, name }) => ({ id, name })))] }

const writes = []
const json = (r, code, body) => { r.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); r.end(JSON.stringify(body)) }
const strapi = http.createServer((req, r) => {
  if (req.method === 'OPTIONS') return json(r, 200, {})
  if (req.method !== 'GET') writes.push(`${req.method} ${req.url}`)
  const who = (req.headers.authorization || '').replace('Bearer jwt-', '')
  if (!SOURCES[who]) return json(r, 401, {})
  if (req.url.startsWith('/api/orders')) return json(r, 200, { data: [{ id: 1, attributes: { active_status: true, expires_on: '31-Dec-2099', product: { data: { attributes: { product_code: 'CBT03' } } } } }] })
  if (req.url.startsWith('/api/users')) return json(r, 200, [{ id: 1, email: email(who) }])
  if (req.url.startsWith('/api/dashboard-sources')) return json(r, 200, { data: SOURCES[who], meta: { pagination: { page: 1, pageCount: 1, total: SOURCES[who].length } } })
  if (req.url.startsWith('/api/timebars')) return json(r, 200, { data: who === 'solo' ? [pubset] : [] })
  json(r, 200, { data: [] })
})
await new Promise(res => strapi.listen(0, '127.0.0.1', res))

const PORT = 3297
const base = `http://127.0.0.1:${PORT}`
const api = `http://127.0.0.1:${strapi.address().port}/api`
const app = spawn('npx', ['next', 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
  env: { ...process.env, AUTH_SECRET: SECRET, AUTH_TRUST_HOST: 'true', CLOUD_API_URL: api, STRAPI_URL: api }, stdio: 'ignore', detached: true,
})
const { chromium } = createRequire(import.meta.url)('playwright')
let browser
try {
  for (let i = 0; ; i++) { try { await fetch(`${base}/robots.txt`); break } catch { if (i > 60) throw new Error('app did not start'); await new Promise(r => setTimeout(r, 500)) } }
  browser = await chromium.launch()
  const pageFor = async who => {
    const token = await encode({ token: { id: 1, email: email(who), name: who, jwt: `jwt-${who}`, primary_role: 'Project Manager' }, secret: SECRET, salt: COOKIE })
    const c = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: process.env.SHOTS ? 2 : 1, extraHTTPHeaders: { Cookie: `${COOKIE}=${token}` } })
    const page = await c.newPage()
    page.on('pageerror', e => { throw e })
    return page
  }
  const shot = (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true })
  const open = async (page, path, title) => { await page.goto(base + path); await page.getByRole('heading', { level: 1, name: title }).last().waitFor(); await page.getByText('Source:').first().waitFor(); return page.locator('main, body').last().innerText() }
  const has = (text, ...parts) => parts.forEach(p => assert.ok(text.includes(p), `missing on the page: ${p}\n${text.slice(0, 1500)}`))

  const solo = await pageFor('solo')
  let text = await open(solo, '/dashboard/reports/weekly-status', 'Weekly Status: Website')
  has(text, 'Report date 16-Dec-2026', 'Written by the project manager', 'Vendor is late', 'Top risks and issues')
  assert.ok(!text.includes('No report date is stored'))
  await shot(solo, 'weekly-status')
  text = await open(solo, '/dashboard/reports/critical-path', 'Critical Path Analysis')
  has(text, 'Report date 16-Dec-2026', 'Longest path', 'Schedule problems')
  await shot(solo, 'critical-path')

  const both = await pageFor('both')
  text = await open(both, '/dashboard/reports/weekly-status', 'Weekly Status: Boiler')
  has(text, 'Report date 30-Nov-2026')
  await both.getByLabel('Project').selectOption('7-P1')
  has(await both.locator('body').innerText(), 'Weekly Status: Website', 'Report date 16-Dec-2026')
  text = await open(both, '/dashboard/reports/critical-path', 'Critical Path Analysis')
  has(text, 'Report date: see each project below', '16-Dec-2026', '30-Nov-2026', '7-A2')
  assert.ok(!text.includes('Predecessor not found'))
  await shot(both, 'critical-path-combined')

  const old = await pageFor('old')
  has(await open(old, '/dashboard/reports/weekly-status', 'Weekly Status: Boiler'), 'No report date is stored for Plant upgrade', '20-Dec-2026')

  // Burndown: the published chart, then the same bar worked out; a project without a chart is worked out at once
  text = await open(both, '/dashboard/visualizations/burndown', 'Burndown: Website')
  has(text, 'Report date 16-Dec-2026', 'as it was run in the app', 'Planned (Baseline)', '96 h')
  await shot(both, 'burndown')
  await both.getByLabel('Report date').selectOption('bars')
  has(await both.locator('body').innerText(), 'From the published task bars', 'Worked out from the published task bars')
  await both.getByLabel('Project').selectOption('31-P1')
  has(await both.locator('body').innerText(), 'Burndown: Boiler', 'Report date 30-Nov-2026', '160 h')
  await shot(both, 'burndown-bars')

  // Supply and Demand over both pubsets, starting at the earliest report date
  text = await open(both, '/dashboard/reports/supply-demand', 'Supply and Demand')
  has(text, 'Starts at report date 30-Nov-2026', 'Report date 16-Dec-2026', 'Supply Target', 'Variance (SP-D)', 'Website', 'Boiler', 'Nov 2026')
  await both.getByLabel('Group by').selectOption('ResourceName')
  await both.getByLabel('Weekly').check()
  await both.getByLabel('Hours').check()
  await both.waitForSelector('td[title="Over capacity"]')
  await shot(both, 'supply-demand-grid')
  await both.getByPlaceholder('Search resources').fill('joe')
  assert.equal(await both.locator('tbody tr').count(), 1)
  await both.getByPlaceholder('Search resources').fill('')
  const [file] = await Promise.all([both.waitForEvent('download'), both.getByRole('button', { name: 'Export CSV' }).click()])
  assert.equal(file.suggestedFilename(), 'supply_demand_weekly_hours.csv')
  await both.getByLabel('Stacked chart').check()
  await both.locator('.recharts-surface').first().waitFor()
  await shot(both, 'supply-demand-chart')

  // Portfolio Detail: one card per portfolio, one tab open at a time
  const investor = await pageFor('ppm')
  text = await open(investor, '/dashboard/reports/portfolio-detail', 'Portfolio Detail Report')
  has(text, 'All portfolios', 'Growth', 'Plant', 'Report date 14-Dec-2026', 'Report date 30-Nov-2026')
  const card = investor.locator('article', { hasText: '5-PF' })
  await card.getByRole('button', { name: 'Portfolio Status' }).click()
  has(await card.innerText(), 'Two projects need money', 'Doors open', '30 days late', 'New store', 'Awaiting review', 'Risks by project')
  await shot(investor, 'portfolio-status')
  await card.getByRole('button', { name: 'Score Cards' }).click()
  text = await card.innerText()
  has(text, 'Strategic Priority (SV Score)', 'Project Duration Balance')
  assert.ok(!text.includes('Risks by project'))
  await shot(investor, 'portfolio-scorecards')
  assert.equal((await fetch(`${base}/dashboard/reports/balanced-scorecard`, { redirect: 'manual' })).headers.get('location'), '/dashboard/reports/portfolio-detail')

  for (const gone of ['/dashboard/reports/capacity-demand', '/dashboard/visualizations/usage-charts']) assert.equal((await fetch(base + gone, { redirect: 'manual' })).headers.get('location'), '/dashboard/reports/supply-demand')
  assert.equal((await fetch(`${base}/dashboard/analytics/cost`, { redirect: 'manual' })).headers.get('location'), '/dashboard/reports')
  assert.deepEqual(writes, [], 'the reports never write')
  console.log('dashboard-reports-app: all tests passed')
} finally {
  await browser?.close()
  try { process.kill(-app.pid) } catch {}
  strapi.close()
}
