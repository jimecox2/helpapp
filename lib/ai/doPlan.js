// The AI Do planner: the app's request body in, the /api/ai/do response out. The route
// (app/api/ai/do/route.js) adds the login check and HTTP; the model test (tools/aiDoEval.mjs)
// calls this directly, so the test measures exactly what users get.
import { toGeminiSchema } from './gemini.js'
import { generateWith, modelFor } from './provider.js'
import { BUILTIN_FUNCTIONS, buildDoSystem, buildDoUserText, maxDoChars } from './prompts/do.js'

const NAME_RE = /^[A-Za-z][A-Za-z0-9_]{1,40}$/
const MAX_ACTIONS = 60

export class DoInputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status }
}

/**
 * @param {object} body   the app's request ({ text, product, statusDate, view, subject, bars, actions })
 * @param {object} [opts] { model } to override ROUTE_MODELS.do (lib/ai/provider.js)
 * @returns {Promise<{ response: object, usage: {input, output}, model: string }>}
 */
export async function planDo(body, { model = modelFor('do') } = {}) {
  const { text = '', product = 'TB', statusDate = '', view = '', subject = null, bars = [], actions = [], fields = [], people = [] } = body || {}
  if (!String(text).trim()) throw new DoInputError('Missing required field: text')
  if (String(text).length > maxDoChars()) throw new DoInputError(`The request is longer than ${maxDoChars()} characters. Split it into two.`)
  if (!Array.isArray(actions) || !actions.length) throw new DoInputError('Missing required field: actions')

  // The app's action list becomes the function list. Names are checked so a bad entry cannot
  // shadow reply / askUser or smuggle text into the declaration.
  const declared = []
  for (const a of actions.slice(0, MAX_ACTIONS)) {
    if (!a || !NAME_RE.test(String(a.name)) || a.name === 'reply' || a.name === 'askUser') continue
    declared.push({
      name: a.name,
      description: String(a.description || '').slice(0, 1500),
      parameters: toGeminiSchema(a.parameters || { type: 'object', properties: {} }),
    })
  }
  if (!declared.length) throw new DoInputError('No valid actions were sent.')
  const known = new Set(declared.map(d => d.name))

  const result = await generateWith(model, {
    system: buildDoSystem({ product, statusDate, view, subject }),
    contents: [{ role: 'user', parts: [{ text: buildDoUserText({ text, bars, fields, people }) }] }],
    functions: [...BUILTIN_FUNCTIONS, ...declared],
    mode: 'ANY',
    // Status notes can turn into 20+ calls (one per task).
    generation: { maxOutputTokens: 8192 },
  })
  const metadata = { model }

  const ask = result.calls.find(c => c.name === 'askUser')
  if (ask) {
    const choices = (Array.isArray(ask.args.choices) ? ask.args.choices : [])
      .filter(c => c && c.tbID).slice(0, 6)
      .map(c => ({ tbID: String(c.tbID), label: String(c.label || c.tbID) }))
    return {
      model, usage: result.usage,
      response: {
        success: true, say: '', after: '', calls: [],
        ask: { question: String(ask.args.question || 'Which one do you mean?'), choices },
        metadata,
      },
    }
  }

  const reply = result.calls.find(c => c.name === 'reply')
  const calls = result.calls
    .filter(c => known.has(c.name))
    .map(c => ({ action: c.name, params: c.args || {} }))
  const unknown = result.calls.filter(c => c.name !== 'reply' && !known.has(c.name)).map(c => c.name)

  return {
    model, usage: result.usage,
    response: {
      success: true,
      say: String(reply?.args?.say || result.text || '').trim(),
      after: String(reply?.args?.after || '').trim(),
      calls,
      ask: null,
      ...(unknown.length ? { dropped: unknown } : {}),
      metadata,
    },
  }
}
