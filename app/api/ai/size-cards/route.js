// AI route /api/ai/size-cards: sizes Agilebars cards (AI Do sizeCards, tbrunp scripts/aido/actionsSprint.js).
// Contract: lib/ai/contract.md.
// Request { cards: [{ id, name, description?, hours?, size? }], history?: [{ name, hours, size? }], notes?,
//           sizes: ["Small", ...], bands?: { Small: 4, ... }, want: "size" | "hours", product? }
// -> { success, cards: [{ id, size?, hours?, reason }], metadata: { model } }.
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { generateWith, modelFor } from '@/lib/ai/provider'
import { parseJsonLoose } from '@/lib/ai/json'
import { buildSizeCardsPrompt, MAX_CARDS } from '@/lib/ai/prompts/sizeCards'

export const dynamic = 'force-dynamic'

const json = (request, data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
})

export async function OPTIONS(request) { return optionsResponse(request) }
export async function GET(request) { return json(request, { error: 'Method not allowed. Use POST.' }, 405) }

export async function POST(request) {
  const denied = await guard(request, { addon: 'ai' })
  if (denied) return denied
  let body
  try { body = await request.json() } catch { return json(request, { success: false, error: 'Body must be JSON.' }, 400) }
  const { cards = [], history = [], notes = '', sizes = [], bands = {}, want = 'hours' } = body || {}
  const list = Array.isArray(cards) ? cards.filter(c => c && c.id) : []
  if (!list.length) return json(request, { success: false, error: 'Missing required field: cards' }, 400)
  if (list.length > MAX_CARDS) return json(request, { success: false, error: `At most ${MAX_CARDS} cards at a time.` }, 400)

  const model = modelFor('size-cards')
  try {
    const result = await generateWith(model, {
      contents: [{ role: 'user', parts: [{ text: buildSizeCardsPrompt({ cards: list, history: Array.isArray(history) ? history : [], notes, sizes: Array.isArray(sizes) ? sizes : [], bands, want }) }] }],
      generation: { temperature: 0.2, maxOutputTokens: 8192, responseMimeType: 'application/json' },
    })
    const parsed = parseJsonLoose(result.text)
    const ids = new Set(list.map(c => String(c.id)))
    const sizeOf = (s) => (sizes || []).find(x => String(x).toLowerCase() === String(s || '').trim().toLowerCase()) || ''
    const out = (Array.isArray(parsed.cards) ? parsed.cards : [])
      .filter(c => c && ids.has(String(c.id)))
      .map(c => ({
        id: String(c.id),
        ...(want === 'size' ? {} : { hours: Math.max(0, Math.round(Number(c.hours) || 0)) }),
        size: sizeOf(c.size),
        reason: String(c.reason || '').trim().slice(0, 200),
      }))
    if (!out.length) return json(request, { success: false, error: 'The AI returned no sizes. Try again.' }, 502)
    return json(request, { success: true, cards: out, metadata: { model } })
  } catch (e) {
    console.error('ai/size-cards error:', e)
    return json(request, { success: false, error: e.message || 'Sizing failed.' }, e.status || 500)
  }
}
