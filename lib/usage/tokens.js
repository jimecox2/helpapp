// lib/usage/tokens.js — server only. Token counts per AI call (Jim, 22 Dec 2026), for Timebars Ltd.'s own cost view.
//
// guard() starts a caller record for the request (startAiCaller, called before its first await so the whole request
// sees it) and fills it in once the login is known. The AI clients (gemini.js, claude.js) call recordTokens() after every
// answer. No route passes anything along, so a new AI route is counted without extra code.
// Sent to tbactivity (POST /usage/ai-call) without waiting: a failed count never slows or breaks an answer. Nothing is
// sent without a Customer ID (login check off) or without ACTIVITY_URL.
import { AsyncLocalStorage } from 'node:async_hooks'

// One store per process, also when Next.js loads this module twice (one copy per route bundle).
const KEY = Symbol.for('timebars.aiCaller')
const als = (globalThis[KEY] ||= new AsyncLocalStorage())

/** Start of a request: { route }. Returns the record to fill in (customerId, email). */
export function startAiCaller(route) {
  const caller = { route: route || 'unknown', customerId: '', email: '' }
  als.enterWith(caller)
  return caller
}

/** After an AI answer. usage: { input, output } tokens. */
export function recordTokens(model, usage) {
  const caller = als.getStore()
  const base = String(process.env.ACTIVITY_URL || '').replace(/\/+$/, '')
  const key = process.env.ACTIVITY_INGEST_KEY || ''
  if (!caller?.customerId || !base || !key || !(usage?.input || usage?.output)) return
  fetch(`${base}/usage/ai-call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Activity-Key': key },
    body: JSON.stringify({
      customer_id: caller.customerId, email: caller.email, route: caller.route, model,
      input_tokens: usage.input || 0, output_tokens: usage.output || 0,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  }).then((r) => { if (!r.ok) console.error(`usage: tbactivity /usage/ai-call answered ${r.status}`) })
    .catch((e) => console.error('usage: tbactivity /usage/ai-call:', e.message))
}
