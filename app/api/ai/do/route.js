// AI route /api/ai/do: the planner behind AI Do, the action-taking command bar in AB / TB / CB.
// The app (tbrunp scripts/aido/aiDoBar.js) calls it at /ai/do. Contract: lib/ai/contract.md.
//
// This route only PLANS. It turns the user's words into calls of the actions the app sent, plus a
// short paragraph. The app checks every call, shows the paragraph with a Run button and runs the
// actions itself in the browser (the data lives in the browser's IndexedDB, not here).
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { generate, toGeminiSchema, GEMINI_MODEL } from '@/lib/ai/gemini'
import { BUILTIN_FUNCTIONS, buildDoSystem, buildDoUserText } from '@/lib/ai/prompts/do'

export const dynamic = 'force-dynamic'

const NAME_RE = /^[A-Za-z][A-Za-z0-9_]{1,40}$/
const MAX_ACTIONS = 60

const json = (request, data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
})

export async function OPTIONS(request) {
  return optionsResponse(request)
}

export async function GET(request) {
  return json(request, { error: 'Method not allowed. Use POST.' }, 405)
}

export async function POST(request) {
  const denied = await guard(request)
  if (denied) return denied

  let body
  try { body = await request.json() } catch { return json(request, { success: false, error: 'Body must be JSON.' }, 400) }

  const { text = '', product = 'TB', statusDate = '', view = '', subject = null, bars = [], actions = [] } = body || {}
  if (!String(text).trim()) return json(request, { success: false, error: 'Missing required field: text' }, 400)
  if (!Array.isArray(actions) || !actions.length) return json(request, { success: false, error: 'Missing required field: actions' }, 400)

  // The app's action list becomes the function list. Names are checked so a bad entry cannot
  // shadow reply / askUser or smuggle text into the declaration.
  const declared = []
  for (const a of actions.slice(0, MAX_ACTIONS)) {
    if (!a || !NAME_RE.test(String(a.name)) || a.name === 'reply' || a.name === 'askUser') continue
    declared.push({
      name: a.name,
      description: String(a.description || '').slice(0, 600),
      parameters: toGeminiSchema(a.parameters || { type: 'object', properties: {} }),
    })
  }
  if (!declared.length) return json(request, { success: false, error: 'No valid actions were sent.' }, 400)
  const known = new Set(declared.map(d => d.name))

  try {
    const result = await generate({
      system: buildDoSystem({ product, statusDate, view, subject }),
      contents: [{ role: 'user', parts: [{ text: buildDoUserText({ text, bars }) }] }],
      functions: [...BUILTIN_FUNCTIONS, ...declared],
      mode: 'ANY',
    })

    const ask = result.calls.find(c => c.name === 'askUser')
    if (ask) {
      const choices = (Array.isArray(ask.args.choices) ? ask.args.choices : [])
        .filter(c => c && c.tbID).slice(0, 6)
        .map(c => ({ tbID: String(c.tbID), label: String(c.label || c.tbID) }))
      return json(request, {
        success: true, say: '', after: '', calls: [],
        ask: { question: String(ask.args.question || 'Which one do you mean?'), choices },
        metadata: { model: GEMINI_MODEL },
      })
    }

    const reply = result.calls.find(c => c.name === 'reply')
    const calls = result.calls
      .filter(c => known.has(c.name))
      .map(c => ({ action: c.name, params: c.args || {} }))
    const unknown = result.calls.filter(c => c.name !== 'reply' && !known.has(c.name)).map(c => c.name)

    return json(request, {
      success: true,
      say: String(reply?.args?.say || result.text || '').trim(),
      after: String(reply?.args?.after || '').trim(),
      calls,
      ask: null,
      ...(unknown.length ? { dropped: unknown } : {}),
      metadata: { model: GEMINI_MODEL },
    })
  } catch (e) {
    console.error('ai/do error:', e)
    const status = e.status || 500
    return json(request, { success: false, error: e.message || 'AI Do failed.' }, status)
  }
}
