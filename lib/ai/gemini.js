// Shared Gemini client for the /api/ai/* routes.
//
// One place for the model name, the key, the timeout and the error shape, so a model upgrade or a
// provider change is one edit here. /api/ai/do uses it first; the older routes still carry their
// own copy of the call and move onto this file in step 2 of the AI Do plan (their request and
// response JSON do not change when they do).
//
// The key goes in the x-goog-api-key header, not the URL, so it never lands in a proxy or access log.
// Server only: never import this from a client component.

export const GEMINI_MODEL = 'gemini-2.5-flash'

const base = () => (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '')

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
 * @param {object} [opts.generation]    generationConfig overrides
 * @param {number} [opts.timeoutMs]
 * @returns {Promise<{ text: string, calls: Array<{name, args}>, raw: object }>}
 */
export async function generate({ system, contents, functions, mode = 'AUTO', generation = {}, timeoutMs = 60000 }) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new GeminiError('GEMINI_API_KEY is not set on the server.', 500)

  const body = {
    contents,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 4096,
      // Planning is short and structured: spend the budget on the answer, not on thinking.
      thinkingConfig: { thinkingBudget: 0 },
      ...generation,
    },
  }
  if (system) body.systemInstruction = { parts: [{ text: system }] }
  if (functions?.length) {
    body.tools = [{ functionDeclarations: functions }]
    body.toolConfig = { functionCallingConfig: { mode } }
  }

  let res
  try {
    res = await fetch(`${base()}/v1beta/models/${GEMINI_MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (e) {
    throw new GeminiError(`Could not reach the AI service: ${e.message}`, 503)
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new GeminiError(`AI service error ${res.status}${detail ? `: ${detail.slice(0, 300)}` : ''}`, res.status === 429 ? 429 : 502)
  }

  const raw = await res.json()
  const parts = raw?.candidates?.[0]?.content?.parts || []
  return {
    text: parts.map(p => p.text || '').join(''),
    calls: parts.filter(p => p.functionCall).map(p => ({ name: p.functionCall.name, args: p.functionCall.args || {} })),
    raw,
  }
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
