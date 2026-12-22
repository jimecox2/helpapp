// Contract test for the /api/ai/* routes. No real Gemini key or Strapi needed: both are stubbed.
// Run:  npm run build && npm run test:ai
import http from 'node:http'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'

const listen = handler => new Promise(res => {
  const s = http.createServer(handler).listen(0, '127.0.0.1', () => res({ s, port: s.address().port }))
})

const geminiCalls = []
const gemini = await listen((req, res) => {
  let b = ''
  req.on('data', c => (b += c))
  req.on('end', () => {
    geminiCalls.push({ url: req.url, body: b, key: req.headers['x-goog-api-key'] })
    res.setHeader('Content-Type', 'application/json')
    // /api/ai/do sends tools: answer with function calls (one action, one made-up name, the reply).
    // A request text containing "WHICH?" gets an askUser call instead.
    if (b.includes('"functionDeclarations"')) {
      const parts = b.includes('WHICH?')
        ? [{ functionCall: { name: 'askUser', args: { question: 'Do you mean NP-001 or NP-014?', choices: [{ tbID: 'NP-001', label: 'NP-001 Tech' }, { tbID: 'NP-014', label: 'NP-014 Tech 2' }] } } }]
        : [
          { functionCall: { name: 'addTasks', args: { parentID: 'NP-001', count: 5 } } },
          { functionCall: { name: 'hackTheBox', args: {} } },
          { functionCall: { name: 'reply', args: { say: 'I will add 5 tasks.', after: 'Name them.' } } },
        ]
      return res.end(JSON.stringify({ candidates: [{ content: { parts } }] }))
    }
    // /api/ai/generate streams (SSE): a Portfolio, a Project, a Task and a Risk, cut into two chunks.
    if (req.url.includes(':streamGenerateContent')) {
      res.setHeader('Content-Type', 'text/event-stream')
      const gen = b.includes('tbTimebars')
        ? JSON.stringify({
          tbTimebars: [
            { tbID: 'P1', tbType: 'Portfolio', tbName: 'Dummy Portfolio', tbSelfKey2: '' },
            { tbID: 'J1', tbType: 'Project', tbName: 'Data Lake', tbSelfKey2: 'P1', tbStart: '01-Jan-2027', tbFinish: '30-Apr-2027' },
            { tbID: 'T1', tbType: 'Task', tbName: 'Design', tbSelfKey2: 'J1', tbWork: 40 },
            { tbID: 'R1', tbType: 'Risk', tbSubType: 'Risk', tbName: 'Vendor late', tbSelfKey2: 'J1' },
          ],
          tbMetaData: [{ tbMDID: 'J1', tbMDObjectivesAndScope: 'Build it' }, { tbMDID: 'R1', tbMDProbability: 'likely', tbMDImpact: 'huge' }],
        })
        : '{"ok":true}'
      const half = Math.floor(gen.length / 2)
      const chunk = (t, fin) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] }, ...(fin ? { finishReason: 'STOP' } : {}) }] })}\n\n`
      return res.end(chunk(gen.slice(0, half)) + chunk(gen.slice(half), true))
    }
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }], usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 30, thoughtsTokenCount: 4 } }))
  })
})
// Strapi: good-token has a live order with the AI add-on, noaddon-token a live order without add-ons.
const topups = [] // paid top-up orders (tbwww /sales/topup)
const STRAPI_USERS = { 'Bearer good-token': 'pm@example.com', 'Bearer noaddon-token': 'plain@example.com' }
const strapi = await listen((req, res) => {
  const email = STRAPI_USERS[req.headers.authorization]
  const path = req.url.split('?')[0]
  res.setHeader('Content-Type', 'application/json')
  // STRAPI_ADMIN_TOKEN: the organisation's orders for the allowances (lib/usage): TBT02 with 2 AI credits per seat
  if (req.headers.authorization === 'Bearer admin-token' && path === '/api/orders') {
    if (decodeURIComponent(req.url).includes('filters[order_type][$eq]=topup')) {
      return res.end(JSON.stringify({ data: topups.map((attributes, i) => ({ id: 50 + i, attributes })) }))
    }
    const product = { data: { id: 5, attributes: { product_code: 'TBT02', limit_ai_credits: 2 } } }
    return res.end(JSON.stringify({ data: [{ id: 9, attributes: { active_status: true, expires_on: '31-Dec-2099', order_type: 'personal', addon_ai: true, product } }] }))
  }
  if (!email) { res.statusCode = 401; return res.end('{}') }
  if (path === '/api/users/me') return res.end(JSON.stringify({ id: 1, email, customer_id: 'TB-TEST' }))
  if (path === '/api/orders') {
    const order = { active_status: true, expires_on: '31-Dec-2099', addon_ai: email === 'pm@example.com' }
    return res.end(JSON.stringify({ data: [{ id: 1, attributes: order }] }))
  }
  res.statusCode = 404; res.end('{}')
})

let n = 0
async function startServer(extraEnv) {
  const port = 3200 + n++
  const env = {
    ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1',
    GEMINI_API_KEY: 'TESTKEY', GEMINI_BASE_URL: `http://127.0.0.1:${gemini.port}`,
    STRAPI_URL: `http://127.0.0.1:${strapi.port}/api`, ...extraEnv,
  }
  for (const k of Object.keys(env)) if (env[k] === undefined) delete env[k]
  const p = spawn('npx', ['next', 'start', '-p', String(port), '-H', '127.0.0.1'], { env, stdio: 'ignore' })
  const base = `http://127.0.0.1:${port}`
  for (let i = 0; i < 60; i++) {
    try { await fetch(base + '/api/ai/help', { method: 'OPTIONS' }); return { base, stop: () => p.kill() } } catch { await new Promise(r => setTimeout(r, 500)) }
  }
  p.kill(); throw new Error('server did not start')
}

const post = (base, path, body, headers = {}) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })
const auth = { Authorization: 'Bearer good-token' }

const bodies = {
  'create-project': { userAsk: 'Build a data lake', contextData: { parentData: {}, statusDate: '01-Oct-2026', childrenSummary: { items: [] } } },
  'create-wbs': { userAsk: 'x', mode: 'taskChildren', contextData: { parentData: {}, childrenSummary: { items: [] } } },
  'staff-tasks': { userAsk: 'x', tasks: [], candidates: [], rules: {} },
  'resource-plan': { projectData: {}, resourcePool: [] },
  bcase: { projectData: {}, resultFields: [] },
}
let failed = 0
const t = async (name, fn) => { try { await fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '-', e.message) } }

// 1. Normal server: login required (default)
let s = await startServer({ AI_RATE_LIMIT_PER_MIN: '100' }) // more requests than the default 30 a minute
for (const [route, body] of Object.entries(bodies)) {
  await t(`${route}: 401 without login`, async () => assert.equal((await post(s.base, `/api/ai/${route}`, body)).status, 401))
  await t(`${route}: 401 with bad token`, async () => assert.equal((await post(s.base, `/api/ai/${route}`, body, { Authorization: 'Bearer nope' })).status, 401))
  await t(`${route}: 200 with login, Gemini model and key sent`, async () => {
    geminiCalls.length = 0
    const r = await post(s.base, `/api/ai/${route}`, body, auth)
    assert.equal(r.status, 200)
    const j = await r.json()
    assert.ok(j && typeof j === 'object')
    // Every route goes through lib/ai/gemini.js: model in the path, key in the header, never in the URL.
    assert.match(geminiCalls[0].url, /^\/v1beta\/models\/gemini-2\.5-flash:(generateContent|streamGenerateContent\?alt=sse)$/)
    assert.equal(geminiCalls[0].key, 'TESTKEY')
  })
}
await t('AI add-on: 403 with a live order that has no AI add-on', async () => {
  const r = await post(s.base, '/api/ai/help', { userQuestion: 'How?', productCode: 'TB', docsContext: '# doc' }, { Authorization: 'Bearer noaddon-token' })
  assert.equal(r.status, 403)
  assert.match((await r.json()).error, /AI.*is an add-on/)
})
await t('help: success shape', async () => {
  const r = await post(s.base, '/api/ai/help', { userQuestion: 'How?', productCode: 'TB', docsContext: '# doc' }, auth)
  assert.equal(r.status, 200)
  const j = await r.json()
  assert.equal(j.success, true); assert.equal(j.answer, '{"ok":true}'); assert.equal(j.metadata.model, 'gemini-2.5-flash'); assert.equal(j.metadata.productCode, 'TB')
})
await t('help: 400 missing userQuestion', async () => assert.equal((await post(s.base, '/api/ai/help', { docsContext: 'x' }, auth)).status, 400))
await t('help: 400 missing docsContext', async () => assert.equal((await post(s.base, '/api/ai/help', { userQuestion: 'x' }, auth)).status, 400))
await t('help: GET gives the worker 405 body', async () => {
  const r = await fetch(s.base + '/api/ai/help'); assert.equal(r.status, 405); assert.deepEqual(await r.json(), { error: 'Method not allowed. Use POST.' })
})
await t('generate: rows for AI Create, Portfolio dropped, metadata merged, risk picklists fixed', async () => {
  const r = await post(s.base, '/api/ai/generate', { text: '# Charter\nBuild a data lake', contextData: { parentData: { tbID: 'PF-9', tbName: 'Ops', tbType: 'Portfolio' } } }, auth)
  assert.equal(r.status, 200)
  const j = await r.json()
  assert.equal(j.success, true)
  assert.deepEqual(j.rows.map(x => x.tbType), ['Project', 'Task', 'Task'])
  const proj = j.rows[0], risk = j.rows[2]
  assert.equal(proj.tbName, 'Data Lake'); assert.equal(proj.tbMDObjectivesAndScope, 'Build it'); assert.equal(proj.tbMDID, undefined)
  assert.equal(j.rows[1].tbSelfKey2, proj.tbID)
  assert.equal(risk.tbSubType, 'Risk'); assert.equal(risk.tbMDProbability, 'Likely'); assert.equal(risk.tbMDImpact, 'Not Assessed')
  assert.ok(geminiCalls.at(-1).body.includes('under the existing Portfolio \\"Ops\\"'))
})
await t('generate: 401 without login, 400 without text', async () => {
  assert.equal((await post(s.base, '/api/ai/generate', { text: 'x' })).status, 401)
  assert.equal((await post(s.base, '/api/ai/generate', { text: '  ' }, auth)).status, 400)
})
await t('samples: list, one file, no path escape, login needed', async () => {
  assert.equal((await fetch(s.base + '/api/ai/samples')).status, 401)
  const list = await (await fetch(s.base + '/api/ai/samples', { headers: auth })).json()
  assert.equal(list.success, true)
  assert.ok(list.files.some(f => f.name === 'Project_Charter.md' && f.type === 'md'))
  const md = await fetch(s.base + '/api/ai/samples?file=Project_Charter.md', { headers: auth })
  assert.equal(md.status, 200); assert.match(md.headers.get('content-type'), /markdown/); assert.ok((await md.text()).length > 100)
  assert.equal((await fetch(s.base + '/api/ai/samples?file=..%2Fpackage.json', { headers: auth })).status, 404)
})
await t('chat: Ask by Guide is switched off (410)', async () => {
  assert.equal((await post(s.base, '/api/chat', { userQuestion: 'x' })).status, 410)
})
const doBody = {
  v: 1, text: 'add 5 blank tasks to NP-001', product: 'TB', statusDate: '04-Dec-2026', view: 'canvas',
  subject: { tbID: 'NP-001', tbType: 'Project', tbName: 'Tech' },
  bars: [{ tbID: 'NP-001', tbType: 'Project', tbName: 'Tech', parent: 'PF-01' }],
  actions: [{ name: 'addTasks', description: 'Add tasks', parameters: { type: 'object', properties: { parentID: { type: 'string' }, count: { type: 'integer' } }, required: ['parentID'] } },
    { name: 'reply', description: 'shadow attempt', parameters: {} }],
}
await t('do: 401 without login', async () => assert.equal((await post(s.base, '/api/ai/do', doBody)).status, 401))
await t('do: plan shape, unknown call dropped, key in header not URL', async () => {
  geminiCalls.length = 0
  const r = await post(s.base, '/api/ai/do', doBody, auth)
  assert.equal(r.status, 200)
  const j = await r.json()
  assert.equal(j.success, true)
  assert.equal(j.say, 'I will add 5 tasks.'); assert.equal(j.after, 'Name them.')
  assert.deepEqual(j.calls, [{ action: 'addTasks', params: { parentID: 'NP-001', count: 5 } }])
  assert.deepEqual(j.dropped, ['hackTheBox']); assert.equal(j.ask, null)
  assert.equal(geminiCalls[0].url, '/v1beta/models/gemini-2.5-flash:generateContent'); assert.equal(geminiCalls[0].key, 'TESTKEY')
  const sent = JSON.parse(geminiCalls[0].body)
  const names = sent.tools[0].functionDeclarations.map(f => f.name)
  assert.deepEqual(names, ['reply', 'askUser', 'addTasks'])
  assert.equal(sent.tools[0].functionDeclarations[2].parameters.properties.count.type, 'INTEGER')
  assert.equal(sent.toolConfig.functionCallingConfig.mode, 'ANY')
})
await t('do: askUser comes back as ask with choices, no calls', async () => {
  const r = await post(s.base, '/api/ai/do', { ...doBody, text: 'WHICH? delete tasks under Tech' }, auth)
  const j = await r.json()
  assert.deepEqual(j.calls, []); assert.equal(j.ask.question, 'Do you mean NP-001 or NP-014?'); assert.equal(j.ask.choices.length, 2)
})
await t('do: 400 without text or actions', async () => {
  assert.equal((await post(s.base, '/api/ai/do', { ...doBody, text: '' }, auth)).status, 400)
  assert.equal((await post(s.base, '/api/ai/do', { ...doBody, actions: [] }, auth)).status, 400)
})
await t('do: 400 over the character limit (MAX_DO_CHARS 2000)', async () => {
  const r = await post(s.base, '/api/ai/do', { ...doBody, text: 'x'.repeat(2001) }, auth)
  assert.equal(r.status, 400); assert.match((await r.json()).error, /2000 characters/)
  assert.equal((await post(s.base, '/api/ai/do', { ...doBody, text: 'add 5 blank tasks ' + 'x'.repeat(1900) }, auth)).status, 200)
})
await t('do: field catalogue and people reach the prompt; sprint rule outside Agilebars', async () => {
  geminiCalls.length = 0
  const fields = [{ f: 'tbMDSeniorLevelCommitment', l: 'Senior Level Commitment', k: 'picklist', lv: 'PJ', o: ['Full', 'Partial'] },
    { f: 'tbMDStatus', l: 'Status', k: 'picklist', lv: 'PJS', o: ['Active'], j: 1 }]
  const r = await post(s.base, '/api/ai/do', { ...doBody, fields, people: ['Jane Smith'] }, auth)
  assert.equal(r.status, 200)
  const sent = JSON.parse(geminiCalls[0].body)
  const user = sent.contents[0].parts[0].text
  assert.match(user, /tbMDSeniorLevelCommitment \| Senior Level Commitment \| picklist \| PJ \| Full \/ Partial \|/)
  assert.match(user, /tbMDStatus \| Status \| picklist \| PJS \| Active \| j=1/)
  assert.match(user, /PEOPLE \(values for k=people\): Jane Smith/)
  assert.match(sent.systemInstruction.parts[0].text, /Burndown Chart is on its right-click menu/)
  // No catalogue sent (older app): no FIELDS section.
  geminiCalls.length = 0
  await post(s.base, '/api/ai/do', doBody, auth)
  assert.doesNotMatch(JSON.parse(geminiCalls[0].body).contents[0].parts[0].text, /FIELDS \(/)
})
await t('do: bars of the right-clicked project carry dates, %, predecessor and owner', async () => {
  geminiCalls.length = 0
  const bars = [{ tbID: 'P1', tbType: 'Project', tbName: 'Portal', parent: 'PF', start: '01-Dec-2026', finish: '30-Jan-2027', pct: 10, pred: '', owner: 'Jim', sub: '' },
    { tbID: 'T1', tbType: 'Task', tbName: 'Docker setup', parent: 'P1', start: '01-Dec-2026', finish: '04-Dec-2026', pct: 100, pred: '', owner: 'Raj', sub: '' },
    { tbID: 'X9', tbType: 'Project', tbName: 'Other', parent: 'PF' }]
  const r = await post(s.base, '/api/ai/do', { ...doBody, bars }, auth)
  assert.equal(r.status, 200)
  const sent = JSON.parse(geminiCalls[0].body)
  const user = sent.contents[0].parts[0].text
  assert.match(user, /T1 \| Task \| Docker setup \| P1 \| 01-Dec-2026 \| 04-Dec-2026 \| 100 \|  \| Raj \|/)
  assert.match(user, /\nX9 \| Project \| Other \| PF\n/)
  assert.match(sent.systemInstruction.parts[0].text, /PROGRESS/)
  assert.match(sent.systemInstruction.parts[0].text, /blocked true with the reason/)
  assert.equal(sent.generationConfig.maxOutputTokens, 8192)
})
await t('do: prompt rules for people, risks, sprints and portfolio follow the product', async () => {
  const { buildDoSystem } = await import('../lib/ai/prompts/do.js')
  const ab = buildDoSystem({ product: 'AB', statusDate: '01-Dec-2026' })
  const tb = buildDoSystem({ product: 'TB', statusDate: '01-Dec-2026' })
  const cb = buildDoSystem({ product: 'CB', statusDate: '01-Dec-2026' })
  for (const txt of [ab, tb, cb]) { assert.match(txt, /logRisksIssues/); assert.match(txt, /sprintReadout/); assert.match(txt, /whoIsFree/) }
  assert.match(ab, /updateProgress per card with lane/)
  assert.match(tb, /closeSprint/); assert.match(tb, /card sizing are Agilebars features/)
  assert.match(ab, /moveLane/); assert.match(ab, /sizeCards/); assert.match(cb, /portfolioAnalysis/)
  assert.match(cb, /scoreNewRequests/)
  assert.match(tb, /Scoring new project requests is a Costbars feature/)
})
await t('rewrite: 401 without login, 400 without text, 200 with text; default is spelling and grammar', async () => {
  const body = { text: 'teh project is on trak', label: 'Executive Summary', product: 'TB' }
  assert.equal((await post(s.base, '/api/ai/rewrite', body)).status, 401)
  assert.equal((await post(s.base, '/api/ai/rewrite', { ...body, text: ' ' }, auth)).status, 400)
  geminiCalls.length = 0
  const r = await post(s.base, '/api/ai/rewrite', body, auth)
  assert.equal(r.status, 200)
  const j = await r.json()
  assert.equal(j.success, true); assert.equal(j.text, '{"ok":true}'); assert.equal(j.metadata.model, 'gemini-2.5-flash')
  const prompt = JSON.parse(geminiCalls[0].body).contents[0].parts[0].text
  assert.match(prompt, /Correct spelling, grammar and punctuation only/); assert.match(prompt, /teh project is on trak/)
  geminiCalls.length = 0
  await post(s.base, '/api/ai/rewrite', { ...body, instruction: 'make it shorter' }, auth)
  assert.match(JSON.parse(geminiCalls[0].body).contents[0].parts[0].text, /Instruction: make it shorter/)
})
await t('portfolio-review: 401 without login, 400 without sections, 200 with analysis', async () => {
  const body = { portfolio: 'A004 Digital Workplace', focus: 'budget', sections: [{ n: 1, title: 'Executive Summary', text: 'On track' }, { n: 2, title: 'Portfolio Performance', text: 'Budget 1.2M, forecast 1.3M' }], product: 'CB' }
  assert.equal((await post(s.base, '/api/ai/portfolio-review', body)).status, 401)
  assert.equal((await post(s.base, '/api/ai/portfolio-review', { ...body, sections: [] }, auth)).status, 400)
  geminiCalls.length = 0
  const r = await post(s.base, '/api/ai/portfolio-review', body, auth)
  const j = await r.json()
  // The stub answers {"ok":true}: no analysis, so the route says so.
  assert.equal(r.status, 502); assert.equal(j.success, false)
  const prompt = JSON.parse(geminiCalls[0].body).contents[0].parts[0].text
  assert.match(prompt, /Budget 1.2M, forecast 1.3M/); assert.match(prompt, /"financialCommentary": "<text>"/); assert.doesNotMatch(prompt, /"resourceCommentary": "<text>"/)
})
await t('size-cards: 401 without login, 400 without cards, prompt carries history and notes', async () => {
  const body = { cards: [{ id: 'T-1', name: 'Login page' }], history: [{ name: 'Signup page', hours: 12, size: 'Medium' }], notes: 'small 4 h', sizes: ['Small', 'Medium'], want: 'hours', product: 'AB' }
  assert.equal((await post(s.base, '/api/ai/size-cards', body)).status, 401)
  assert.equal((await post(s.base, '/api/ai/size-cards', { ...body, cards: [] }, auth)).status, 400)
  geminiCalls.length = 0
  const r = await post(s.base, '/api/ai/size-cards', body, auth)
  assert.equal(r.status, 502)
  const prompt = JSON.parse(geminiCalls[0].body).contents[0].parts[0].text
  assert.match(prompt, /Signup page \| 12 h \| Medium/); assert.match(prompt, /small 4 h/); assert.match(prompt, /T-1: Login page/)
})
await t('no CORS headers by default', async () => {
  const r = await post(s.base, '/api/ai/help', { userQuestion: 'x', docsContext: 'x' }, { ...auth, Origin: 'https://evil.example' })
  assert.equal(r.headers.get('access-control-allow-origin'), null)
})
s.stop()

// 2. Login off, CORS allowlist, key missing
s = await startServer({ AI_REQUIRE_LOGIN: 'false', AI_ALLOWED_ORIGINS: 'https://tb.timebars.com', GEMINI_API_KEY: undefined })
await t('AI_REQUIRE_LOGIN=false: no token needed; missing key gives 500 {error}', async () => {
  const r = await post(s.base, '/api/ai/bcase', bodies.bcase); assert.equal(r.status, 500); assert.match((await r.json()).error, /GEMINI_API_KEY/)
})
await t('CORS: allowed origin echoed, preflight ok', async () => {
  const r = await fetch(s.base + '/api/ai/bcase', { method: 'OPTIONS', headers: { Origin: 'https://tb.timebars.com' } })
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://tb.timebars.com')
})
s.stop()

// 3. Rate limit
s = await startServer({ AI_REQUIRE_LOGIN: 'false', AI_RATE_LIMIT_PER_MIN: '3' })
await t('rate limit: 4th request in a minute gets 429', async () => {
  const codes = []
  for (let i = 0; i < 4; i++) codes.push((await post(s.base, '/api/ai/bcase', bodies.bcase)).status)
  assert.deepEqual(codes, [200, 200, 200, 429])
})
s.stop()

// 4. AI credits (lib/usage): a fake tbactivity counts, the organisation has 2 credits; the third call is refused
const counts = {}
const aiCalls = []
const activity = await listen((req, res) => {
  let raw = ''
  req.on('data', c => { raw += c })
  req.on('end', () => {
    res.setHeader('Content-Type', 'application/json')
    if (req.headers['x-activity-key'] !== 'k') { res.statusCode = 401; return res.end('{}') }
    const path = req.url.split('?')[0]
    if (path === '/usage/add') {
      const b = JSON.parse(raw)
      counts[b.kind] = (counts[b.kind] || 0) + b.count
      return res.end(JSON.stringify({ month: '2026-12', kind: b.kind, used: counts[b.kind], extra: 0 }))
    }
    if (path === '/usage/ai-call') { aiCalls.push(JSON.parse(raw)); return res.end('{"ok":true}') }
    if (path === '/usage/read') {
      const totals = Object.fromEntries(['ai', 'texts', 'messages', 'snapshots'].map(k => [k, { used: counts[k] || 0, tokens: 0, extra: 0 }]))
      return res.end(JSON.stringify({ month: '2026-12', customer_id: 'TB-TEST', totals, people: [] }))
    }
    res.statusCode = 404; res.end('{}')
  })
})
s = await startServer({ ACTIVITY_URL: `http://127.0.0.1:${activity.port}`, ACTIVITY_INGEST_KEY: 'k', STRAPI_ADMIN_TOKEN: 'admin-token', CLOUD_API_URL: `http://127.0.0.1:${strapi.port}/api` })
const ask = () => post(s.base, '/api/ai/help', { userQuestion: 'How?', productCode: 'TB', docsContext: '# doc' }, auth)
await t('AI credits: counted per call, 429 once the organisation has used them', async () => {
  assert.equal((await ask()).status, 200)
  assert.equal((await ask()).status, 200)
  assert.equal(counts.ai, 2)
  const r = await ask()
  assert.equal(r.status, 429)
  assert.match((await r.json()).error, /used this month's ai credits/i)
  assert.equal(counts.ai, 2)
})
await t('tokens: each answered AI call is reported with its caller, route and model; a refused one is not', async () => {
  await new Promise(r => setTimeout(r, 200))
  const one = { customer_id: 'TB-TEST', email: 'pm@example.com', route: 'help', model: 'gemini-2.5-flash', input_tokens: 1200, output_tokens: 34 }
  assert.deepEqual(aiCalls, [one, one])
})
await t('AI usage for the app: meters and the 80 % warning', async () => {
  const r = await fetch(`${s.base}/api/ai/usage`, { headers: auth })
  assert.equal(r.status, 200)
  const j = await r.json()
  const ai = j.meters.find(m => m.key === 'ai')
  assert.deepEqual([ai.used, ai.limit, ai.warn], [2, 2, true])
  assert.match(j.warning, /100% of its month's ai credits/)
})
s.stop()
topups.push({ order_type: 'topup', tb_status: 'paid', topup_kind: 'ai', topup_qty: 100, topup_month: new Date().toISOString().slice(0, 7) })
s = await startServer({ ACTIVITY_URL: `http://127.0.0.1:${activity.port}`, ACTIVITY_INGEST_KEY: 'k', STRAPI_ADMIN_TOKEN: 'admin-token', CLOUD_API_URL: `http://127.0.0.1:${strapi.port}/api` })
await t('top-up: the same organisation may go on, two callers at once keep their own route', async () => {
  aiCalls.length = 0
  const [a, b] = await Promise.all([post(s.base, '/api/ai/help', { userQuestion: 'How?', productCode: 'TB', docsContext: '# doc' }, auth), post(s.base, '/api/ai/bcase', bodies.bcase, auth)])
  assert.deepEqual([a.status, b.status], [200, 200])
  await new Promise(r => setTimeout(r, 200))
  assert.deepEqual(aiCalls.map(c => c.route).sort(), ['bcase', 'help'])
  const j = await (await fetch(`${s.base}/api/ai/usage`, { headers: auth })).json()
  assert.equal(j.meters.find(m => m.key === 'ai').limit, 102)
})
s.stop()
activity.s.close()
gemini.s.close(); strapi.s.close()
console.log(failed ? `\n${failed} FAILED` : '\nall passed')

process.exit(failed ? 1 : 0)
