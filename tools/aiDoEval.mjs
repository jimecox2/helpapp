// AI Do model test: runs the 25 requests in tests/aido-eval/cases.json through the real planner
// (lib/ai/doPlan.js) for each model, scores the plans and writes an accuracy and cost report.
//
//   node tools/aiDoEval.mjs                          the default candidate list below
//   AIDO_EVAL_MODELS=gemini-2.5-flash,claude-haiku-5-5 node tools/aiDoEval.mjs
//   AIDO_EVAL_ONLY=1,7,13 ...                         just those cases
//
// Needs GEMINI_API_KEY for Gemini models and ANTHROPIC_API_KEY for Claude models, in the
// environment (a model whose key is missing is skipped and says so). Every run costs real money:
// about 4,000 tokens per request, 25 requests per model. Output: tools/out/aido-eval-<date>.md
// and .json.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { planDo } from '../lib/ai/doPlan.js'
import { costOf, isClaude, PRICES } from '../lib/ai/provider.js'
import { scoreCase } from './aiDoEvalScore.mjs'

const here = new URL('.', import.meta.url)
const base = JSON.parse(readFileSync(new URL('../tests/aido-eval/request-tb.json', here)))
const { cases } = JSON.parse(readFileSync(new URL('../tests/aido-eval/cases.json', here)))

const DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite', 'claude-haiku-5-5', 'claude-sonnet-5-5']
const models = (process.env.AIDO_EVAL_MODELS || DEFAULT_MODELS.join(',')).split(',').map(s => s.trim()).filter(Boolean)
const only = new Set((process.env.AIDO_EVAL_ONLY || '').split(',').map(s => s.trim()).filter(Boolean).map(Number))
const run = only.size ? cases.filter(c => only.has(c.id)) : cases

const results = []
for (const model of models) {
  const keyName = isClaude(model) ? 'ANTHROPIC_API_KEY' : 'GEMINI_API_KEY'
  if (!process.env[keyName]) { console.log(`${model}: skipped, ${keyName} is not set`); results.push({ model, skipped: `${keyName} not set` }); continue }
  const rows = []
  for (const c of run) {
    const body = { ...base, text: c.text, ...('subject' in c ? { subject: c.subject } : {}) }
    const t0 = Date.now()
    let response, usage = { input: 0, output: 0 }
    try {
      ({ response, usage } = await planDo(body, { model }))
    } catch (e) {
      response = { success: false, error: e.message }
    }
    const ms = Date.now() - t0
    const s = scoreCase(c, response)
    rows.push({ id: c.id, text: c.text, pass: s.pass, why: s.why, say: response.say || '', ms, usage, cost: costOf(model, usage) })
    console.log(`${model} #${c.id} ${s.pass ? 'PASS' : 'FAIL'} ${ms}ms ${s.pass ? '' : s.why}`)
  }
  results.push({ model, rows })
}

// --- report --------------------------------------------------------------------------------
const day = new Date().toISOString().slice(0, 10)
const sum = (a, f) => a.reduce((t, r) => t + (f(r) || 0), 0)
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0 }
const lines = [`# AI Do model test, ${day}`, '', `${run.length} requests from tests/aido-eval/cases.json, Timebars demo data. Prices from lib/ai/provider.js (USD per 1M tokens).`, '',
  '| Model | Correct | Median time | Avg tokens in / out | Cost of this run | Cost per 1,000 requests |', '|---|---|---|---|---|---|']
for (const r of results) {
  if (r.skipped) { lines.push(`| ${r.model} | skipped (${r.skipped}) | | | | |`); continue }
  const n = r.rows.length, ok = r.rows.filter(x => x.pass).length
  const cost = sum(r.rows, x => x.cost)
  lines.push(`| ${r.model} | ${ok} / ${n} (${Math.round(100 * ok / n)}%) | ${(median(r.rows.map(x => x.ms)) / 1000).toFixed(1)} s | ${Math.round(sum(r.rows, x => x.usage.input) / n)} / ${Math.round(sum(r.rows, x => x.usage.output) / n)} | ${PRICES[r.model] ? `$${cost.toFixed(4)}` : 'no price'} | ${PRICES[r.model] ? `$${(cost / n * 1000).toFixed(2)}` : ''} |`)
}
for (const r of results.filter(x => !x.skipped)) {
  lines.push('', `## ${r.model}`, '', '| # | Request | Result | What it did |', '|---|---|---|---|')
  for (const x of r.rows) lines.push(`| ${x.id} | ${x.text.replace(/\|/g, '/')} | ${x.pass ? 'pass' : '**fail**'} | ${x.why.replace(/\|/g, '/').slice(0, 300)} |`)
}
mkdirSync(new URL('out/', here), { recursive: true })
writeFileSync(new URL(`out/aido-eval-${day}.md`, here), lines.join('\n') + '\n')
writeFileSync(new URL(`out/aido-eval-${day}.json`, here), JSON.stringify(results, null, 1))
console.log(lines.slice(0, 6 + results.length).join('\n'))
