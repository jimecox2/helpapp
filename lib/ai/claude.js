// Claude client for the /api/ai/* routes, the same shape as generate() in lib/ai/gemini.js, so a
// route switches provider by model id alone (lib/ai/provider.js). Added for the AI Do model test
// (6 Dec 2026). Server only: never import this from a client component.
//
// The key is ANTHROPIC_API_KEY in the server environment (the SDK reads it). Callers pass Gemini-
// shaped contents and function declarations; they are converted here.
import Anthropic from '@anthropic-ai/sdk'
import { GeminiError } from './gemini.js'
import { recordTokens } from '../usage/tokens.js'

export const KEY_MISSING_CLAUDE = 'ANTHROPIC_API_KEY is not set on the server (add it to $TB/secrets.env, then run 03-make-passwords.sh and deploy-all.sh; local dev: .env.local).'

let client = null
const getClient = () => (client ||= new Anthropic({ maxRetries: 1 }))

// Gemini schema (upper-case types) -> JSON Schema.
export function fromGeminiSchema(schema) {
  if (!schema || typeof schema !== 'object') return { type: 'string' }
  const out = {}
  for (const [k, v] of Object.entries(schema)) {
    if (k === 'type') out.type = String(v).toLowerCase()
    else if (k === 'properties') out.properties = Object.fromEntries(Object.entries(v || {}).map(([p, s]) => [p, fromGeminiSchema(s)]))
    else if (k === 'items') out.items = fromGeminiSchema(v)
    else if (k !== 'nullable') out[k] = v
  }
  return out
}

/**
 * Same options and result as gemini.generate(). mode 'ANY' (a function call is required) is asked
 * for in the system text: the current Claude models take only tool_choice auto.
 */
export async function generate({ system, contents, functions, mode = 'AUTO', generation = {}, timeoutMs = 60000, model }) {
  if (!process.env.ANTHROPIC_API_KEY) throw new GeminiError(KEY_MISSING_CLAUDE, 500)

  const messages = (contents || []).map(c => ({
    role: c.role === 'model' ? 'assistant' : 'user',
    content: (c.parts || []).map(p => p.text || '').join('\n'),
  }))
  const tools = (functions || []).map(f => ({
    name: f.name,
    description: f.description || '',
    input_schema: { type: 'object', ...fromGeminiSchema(f.parameters || { type: 'OBJECT', properties: {} }) },
  }))
  const sys = [system, mode === 'ANY' && tools.length ? 'Answer only by calling the functions provided; never answer in plain text.' : '']
    .filter(Boolean).join('\n\n')

  const params = {
    model,
    max_tokens: generation.maxOutputTokens || 4096,
    ...(sys ? { system: sys } : {}),
    messages,
    ...(tools.length ? { tools, tool_choice: { type: 'auto' } } : {}),
    // Planning is short and structured: low effort keeps it quick and cheap.
    output_config: { effort: generation.effort || 'low' },
  }
  // Sonnet and Opus can decline a request on safety grounds; the server then retries on its
  // default fallback model in the same call. Haiku has no server-side fallback.
  const withFallback = /^claude-(sonnet|opus)-/.test(model)

  let res
  try {
    res = withFallback
      ? await getClient().beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { timeout: timeoutMs })
      : await getClient().messages.create(params, { timeout: timeoutMs })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new GeminiError('The AI service is busy. Try again in a minute.', 429)
    if (e instanceof Anthropic.APIConnectionTimeoutError) throw new GeminiError(`The AI service took longer than ${Math.round(timeoutMs / 1000)} seconds. Try a shorter text.`, 504)
    if (e instanceof Anthropic.APIConnectionError) throw new GeminiError(`Could not reach the AI service: ${e.message}`, 503)
    if (e instanceof Anthropic.APIError) throw new GeminiError(`AI service error ${e.status}: ${String(e.message).slice(0, 300)}`, 502)
    throw e
  }

  let text = ''
  const calls = []
  for (const b of res.content || []) {
    if (b.type === 'text') text += b.text
    if (b.type === 'tool_use') calls.push({ name: b.name, args: b.input || {} })
  }
  const u = res.usage || {}
  const usage = { input: (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), output: u.output_tokens || 0 }
  recordTokens(model, usage)
  return {
    text,
    calls,
    finishReason: res.stop_reason || null,
    usage,
    raw: { id: res.id, model: res.model },
  }
}
