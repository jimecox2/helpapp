// AI route /api/ai/rewrite: rewrites the text of one field (AI Do rewriteField, tbrunp scripts/aido/actions.js).
// Request { text, instruction?, label?, product? } -> { success, text, metadata: { model } }. Contract: lib/ai/contract.md.
// With no instruction it corrects spelling and grammar only.
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { generateWith, modelFor } from '@/lib/ai/provider'
import { buildRewritePrompt, MAX_REWRITE_CHARS } from '@/lib/ai/prompts/rewrite'

export const dynamic = 'force-dynamic'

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
  const denied = await guard(request, { addon: 'ai' })
  if (denied) return denied

  let body
  try { body = await request.json() } catch { return json(request, { success: false, error: 'Body must be JSON.' }, 400) }
  const { text = '', instruction = '', label = '', product = 'TB' } = body || {}
  if (!String(text).trim()) return json(request, { success: false, error: 'Missing required field: text' }, 400)
  if (String(text).length > MAX_REWRITE_CHARS) return json(request, { success: false, error: `The text is longer than ${MAX_REWRITE_CHARS} characters.` }, 400)

  const model = modelFor('rewrite')
  try {
    const result = await generateWith(model, {
      contents: [{ role: 'user', parts: [{ text: buildRewritePrompt({ text, instruction, label, product }) }] }],
      generation: { temperature: 0.2, maxOutputTokens: 8192 },
    })
    const out = String(result.text || '').trim()
    if (!out) return json(request, { success: false, error: 'The AI returned no text. Try again.' }, 502)
    return json(request, { success: true, text: out, metadata: { model } })
  } catch (e) {
    console.error('ai/rewrite error:', e)
    return json(request, { success: false, error: e.message || 'Rewrite failed.' }, e.status || 500)
  }
}
