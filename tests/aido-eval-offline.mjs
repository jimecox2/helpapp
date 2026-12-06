// AI Do model test, without a model: the scorer's rules, and the whole runner against stub
// Gemini and Claude servers (no key, no cost). Run: npm run test:aido-eval
import assert from 'node:assert/strict'
import http from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync } from 'node:fs'
import { scoreCase, valueMatches } from '../tools/aiDoEvalScore.mjs'

let failed = 0
const t = async (name, fn) => { try { await fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '\n   ', e.message) } }

await t('values: case, regex, arrays in any order, numbers', () => {
  assert.ok(valueMatches('A012', 'a012'))
  assert.ok(valueMatches({ re: '^red$' }, 'Red'))
  assert.ok(valueMatches(['A019', 'B031'], ['B031', 'A019']))
  assert.ok(!valueMatches(['A019', 'B031'], ['B031']))
  assert.ok(valueMatches(-5, '-5')); assert.ok(!valueMatches(10, 0))
})
await t('cases: plan order, extra calls fail, ask and reply-only', () => {
  const c = { expect: [{ action: 'renameBar', params: { tbID: 'A012' } }, { action: 'moveBar', params: { downPx: 100 } }] }
  assert.ok(scoreCase(c, { calls: [{ action: 'renameBar', params: { tbID: 'A012', newName: 'x' } }, { action: 'moveBar', params: { tbID: 'A012', downPx: 100 } }] }).pass)
  assert.ok(!scoreCase(c, { calls: [{ action: 'moveBar', params: { downPx: 100 } }, { action: 'renameBar', params: { tbID: 'A012' } }] }).pass)
  assert.ok(!scoreCase({ expect: [c.expect[0]] }, { calls: [c.expect[0], c.expect[1]] }).pass)
  assert.ok(scoreCase({ ask: true }, { ask: { question: 'which?' }, calls: [] }).pass)
  assert.ok(!scoreCase({ ask: true }, { calls: [{ action: 'deleteBars', params: {} }] }).pass)
  assert.ok(scoreCase({ replyOnly: true }, { calls: [], say: 'I cannot email.' }).pass)
  assert.ok(!scoreCase({ expect: [] }, { success: false, error: 'x' }).pass)
})
await t('cases file: 25 cases, ids 1-25, every tbID is in the request bars', () => {
  const { cases } = JSON.parse(readFileSync(new URL('./aido-eval/cases.json', import.meta.url)))
  const bars = new Set(JSON.parse(readFileSync(new URL('./aido-eval/request-tb.json', import.meta.url))).bars.map(b => b.tbID))
  assert.equal(cases.length, 25); assert.deepEqual(cases.map(c => c.id), [...Array(25)].map((_, i) => i + 1))
  for (const c of cases) for (const plan of c.anyOf || [c.expect || []]) for (const e of plan) for (const [k, v] of Object.entries(e.params)) {
    if (/ID$/.test(k) && typeof v === 'string') assert.ok(bars.has(v), `case ${c.id} ${k}=${v}`)
    if (/IDs$/.test(k)) for (const id of v) assert.ok(bars.has(id), `case ${c.id} ${id}`)
  }
})

// Stub providers: both answer case 1 correctly (moveBar A012 down 200) whatever is asked.
const seen = { gemini: [], claude: [] }
const listen = (fn) => new Promise(r => { const s = http.createServer((q, a) => { let b = ''; q.on('data', d => b += d); q.on('end', () => fn(q, a, b)) }); s.listen(0, '127.0.0.1', () => r(s)) })
const gem = await listen((q, a, b) => {
  seen.gemini.push({ url: q.url, body: JSON.parse(b) })
  a.setHeader('Content-Type', 'application/json')
  a.end(JSON.stringify({ candidates: [{ content: { parts: [{ functionCall: { name: 'moveBar', args: { tbID: 'A012', downPx: 200 } } }, { functionCall: { name: 'reply', args: { say: 'Moving A012 down.' } } }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 3000, candidatesTokenCount: 40, thoughtsTokenCount: 10 } }))
})
const cla = await listen((q, a, b) => {
  seen.claude.push({ url: q.url, headers: q.headers, body: JSON.parse(b) })
  a.setHeader('Content-Type', 'application/json')
  a.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'tool_use', content: [
    { type: 'tool_use', id: 't1', name: 'moveBar', input: { tbID: 'A012', downPx: 200 } }, { type: 'tool_use', id: 't2', name: 'reply', input: { say: 'Moving A012 down.' } }],
  usage: { input_tokens: 3200, output_tokens: 60 } }))
})
// Async: the stub servers live in this process and must keep answering while the runner runs.
await t('runner: both providers, scored, priced, report written', async () => {
  const { stdout: out } = await promisify(execFile)('node', ['tools/aiDoEval.mjs'], { encoding: 'utf8', timeout: 60000, env: { ...process.env,
    GEMINI_API_KEY: 'stub', GEMINI_BASE_URL: `http://127.0.0.1:${gem.address().port}`,
    ANTHROPIC_API_KEY: 'stub', ANTHROPIC_BASE_URL: `http://127.0.0.1:${cla.address().port}`,
    AIDO_EVAL_MODELS: 'gemini-2.5-flash,gemini-3-flash-preview,claude-haiku-5-5,claude-sonnet-5-5', AIDO_EVAL_ONLY: '1,13' } })
  assert.match(out, /\| gemini-2\.5-flash \| 1 \/ 2 \(50%\)/)
  assert.match(out, /\| claude-haiku-5-5 \| 1 \/ 2 \(50%\)/)
  // Gemini 2.5: no thinking; Gemini 3: thinking level low. Model in the path, key in the header.
  assert.deepEqual(seen.gemini[0].body.generationConfig.thinkingConfig, { thinkingBudget: 0 })
  assert.equal(seen.gemini[0].body.toolConfig.functionCallingConfig.mode, 'ANY')
  const g3 = seen.gemini.find(x => x.url.includes('gemini-3-flash-preview'))
  assert.deepEqual(g3.body.generationConfig.thinkingConfig, { thinkingLevel: 'low' })
  // Claude: JSON Schema with lower-case types, tool_choice auto, low effort; fallback beta on Sonnet only.
  const h = seen.claude.find(x => x.body.model === 'claude-haiku-5-5')
  assert.equal(h.body.tool_choice.type, 'auto'); assert.equal(h.body.output_config.effort, 'low')
  assert.equal(h.body.tools.find(x => x.name === 'moveBar').input_schema.properties.downPx.type, 'integer')
  assert.equal(h.body.fallbacks, undefined)
  const s = seen.claude.find(x => x.body.model === 'claude-sonnet-5-5')
  assert.equal(s.body.fallbacks, 'default'); assert.match(String(s.headers['anthropic-beta']), /server-side-fallback-2026-07-01/)
  assert.match(s.body.system, /never answer in plain text/)
})
gem.close(); cla.close()
if (failed) { console.log(`${failed} failed`); process.exit(1) }
console.log('all passed')
