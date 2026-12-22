// Shared Gemini client for the /api/ai/* routes.
//
// One place for the model name, the key, the timeout and the error shape, so a model upgrade or a
// provider change is one edit here. Every /api/ai/* route calls Gemini through this file
// (AI Do plan step 2, 5 Dec 2026); their request and response JSON did not change.
// Long JSON generations (create-wbs, generate) use stream: true - see generate() below.
//
// The key goes in the x-goog-api-key header, not the URL, so it never lands in a proxy or access log.
// Server only: never import this from a client component.

import { recordTokens } from '../usage/tokens.js'

export const GEMINI_MODEL = 'gemini-2.5-flash'

const base = () => (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '')

// Said when the server has no key: where an admin puts it.
export const KEY_MISSING = 'GEMINI_API_KEY is not set on the server (paste it into $TB/secrets.env, then run 03-make-passwords.sh and deploy-all.sh; local dev: .env.local).'

export class GeminiError extends Error {
  constructor(message, status = 500) {
    super(message)
    this.status = status
  }
}

/**
 * POST one generateContent request.
 * @param {object} opts
 * @param {string} [opts.system]        system instruction text
 * @param {Array}  opts.contents        Gemini contents ([{ role, parts: [{ text }] }])
 * @param {Array}  [opts.functions]     function declarations (Gemini schema, see toGeminiSchema)
 * @param {string} [opts.mode]          function calling mode: 'ANY' | 'AUTO' (default AUTO)
 * @param {object} [opts.generation]    generationConfig overrides; a key set to undefined is left
 *                                      out (thinkingConfig: undefined = the model's own thinking)
 * @param {boolean} [opts.stream]       use streamGenerateContent (SSE). The plain endpoint closes the
 *                                      connection at about 60 s with nothing sent, so a large JSON
 *                                      generation must stream to finish.
 * @param {number} [opts.timeoutMs]
 * @param {string} [opts.model]       a Gemini model id (default GEMINI_MODEL); see lib/ai/provider.js
 * @returns {Promise<{ text: string, calls: Array<{name, args}>, finishReason: string|null, usage: {input, output}, raw: object }>}
 */
export async function generate({ system, contents, functions, mode = 'AUTO', generation = {}, stream = false, timeoutMs = 60000, model = GEMINI_MODEL }) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new GeminiError(KEY_MISSING, 500)

  const body = {
    contents,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 4096,
      // Planning is short and structured: spend the budget on the answer, not on thinking.
      // Gemini 3 models take a thinking level instead of a budget (and cannot turn it off).
      thinkingConfig: /^gemini-[3-9]/.test(model) ? { thinkingLevel: 'low' } : { thinkingBudget: 0 },
      ...generation,
    },
  }
  if (system) body.systemInstruction = { parts: [{ text: system }] }
  if (functions?.length) {
    body.tools = [{ functionDeclarations: functions }]
    body.toolConfig = { functionCallingConfig: { mode } }
  }

  const url = stream
    ? `${base()}/v1beta/models/${model}:streamGenerateContent?alt=sse`
    : `${base()}/v1beta/models/${model}:generateContent`
  let res
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (e) {
    if (e.name === 'TimeoutError' || e.name === 'AbortError') {
      throw new GeminiError(`The AI service took longer than ${Math.round(timeoutMs / 1000)} seconds. Try a shorter text.`, 504)
    }
    throw new GeminiError(`Could not reach the AI service: ${e.cause?.code || e.message}`, 503)
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new GeminiError(`AI service error ${res.status}${detail ? `: ${detail.slice(0, 300)}` : ''}`, res.status === 429 ? 429 : 502)
  }

  // A stream is lines of "data: {chunk}"; each chunk has the same shape as a whole answer.
  const chunks = stream
    ? (await res.text()).split('\n').map(l => l.trim()).filter(l => l.startsWith('data:'))
      .map(l => { try { return JSON.parse(l.slice(5).trim()) } catch { return null } }).filter(Boolean)
    : [await res.json()]

  let text = ''
  let finishReason = null
  let blockReason = null
  const usage = { input: 0, output: 0 }
  const calls = []
  for (const c of chunks) {
    const cand = c?.candidates?.[0]
    for (const p of cand?.content?.parts || []) {
      if (p.thought) continue
      if (p.text) text += p.text
      if (p.functionCall) calls.push({ name: p.functionCall.name, args: p.functionCall.args || {} })
    }
    if (cand?.finishReason) finishReason = cand.finishReason
    if (c?.promptFeedback?.blockReason) blockReason = c.promptFeedback.blockReason
    // Thinking tokens are billed as output. In a stream the last chunk carries the totals.
    const u = c?.usageMetadata
    if (u) usage.input = u.promptTokenCount || 0, usage.output = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0)
  }
  recordTokens(model, usage)
  return { text, calls, finishReason: blockReason || finishReason, usage, raw: stream ? { chunks: chunks.length } : chunks[0] }
}

/**
 * The common case for the older routes: one prompt in, JSON text out.
 * thinking: true keeps the model's own thinking (what these routes always had).
 */
export function generateJson(prompt, { temperature = 0.3, maxOutputTokens = 8192, thinking = true, stream = false, timeoutMs = 120000 } = {}) {
  return generate({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generation: {
      temperature, maxOutputTokens, responseMimeType: 'application/json',
      thinkingConfig: thinking ? undefined : { thinkingBudget: 0 },
    },
    stream, timeoutMs,
  })
}

// Gemini takes an OpenAPI-style subset of JSON Schema with upper-case types. The app sends plain
// JSON Schema; this keeps only the keys Gemini accepts.
const KEEP = new Set(['type', 'description', 'enum', 'items', 'properties', 'required', 'nullable', 'minimum', 'maximum', 'format'])
export function toGeminiSchema(schema) {
  if (!schema || typeof schema !== 'object') return { type: 'STRING' }
  const out = {}
  for (const [k, v] of Object.entries(schema)) {
    if (!KEEP.has(k)) continue
    if (k === 'type') out.type = String(v).toUpperCase()
    else if (k === 'properties') out.properties = Object.fromEntries(Object.entries(v || {}).map(([p, s]) => [p, toGeminiSchema(s)]))
    else if (k === 'items') out.items = toGeminiSchema(v)
    else if (k === 'enum') out.enum = (v || []).map(String)
    else out[k] = v
  }
  if (!out.type) out.type = out.properties ? 'OBJECT' : 'STRING'
  return out
}
