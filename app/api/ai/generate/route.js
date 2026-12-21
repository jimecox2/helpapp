// AI route /api/ai/generate: "Project from a document" in the app's AI Create Assistant (L1 Portfolio).
// The app (tbrunp scripts/ai/aiCreateFromDocument.js) calls it at /ai/generate. It was /api/generate,
// used by the AI Generator page here, which is gone (Jim, 4 Dec 2026): its job moved into the app.
//
// Request:  { text, contextData?: { parentData: { tbID, tbName, tbType }, statusDate } }
//   text = the user's pasted or dropped document(s): markdown, CSV rows, a risk list, plus any instructions.
// Response: { success: true, _control: { notes }, rows: [...] }  - the AI Create row shape (tb* and tbMD*
//   fields mixed, tbID a throwaway key, tbSelfKey2 the parent's key), so the app saves it with the same
//   ingest as every other AI Create route. No Portfolio row: the project goes under the L1 it was run from.
//   Errors: { success: false, error } with 400 / 500.
// The request and response JSON are shared with the app: change them on both sides together.
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { generateJson } from '@/lib/ai/gemini'
import { parseJsonLoose } from '@/lib/ai/json'
import { buildGeneratorPrompt, normalizeGeneratedData } from '@/lib/tbGenerator'

export const dynamic = 'force-dynamic'

// Cap on the text (characters) so one request cannot run up a huge Gemini bill.
const MAX_INPUT_CHARS = 200000

const json = (request, data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
})

export async function OPTIONS(request) {
  return optionsResponse(request)
}

function docsBlock(text) {
  return `═══════════════════════════════════════\n` +
    `📄 Pasted by the user (may hold markdown, CSV rows with a header row of tbTimebars field names, a risk list, and their instructions)\n` +
    `═══════════════════════════════════════\n\n${text}\n`
}

const empty = v => v === undefined || v === null || v === '' || v === 0
// Keys the app sets itself when it saves a row (ids, mirrors, canvas placement).
const APP_OWNED = new Set(['tbMDID', 'tbMDName', 'tbMDTypes', 'tbMDSubtype', 'canvasNo', 'tbCoordTop', 'kbCoordTop'])
const ALWAYS = ['tbID', 'tbSelfKey2', 'tbName', 'tbType', 'tbStart', 'tbFinish']

// Generator output ({ tbTimebars, tbMetaData } full rows) -> sparse AI Create rows, Portfolio dropped.
function toCreateRows(data) {
  const metaById = new Map((data.tbMetaData || []).map(m => [String(m.tbMDID), m]))
  const rows = []
  for (const bar of data.tbTimebars || []) {
    if (bar.tbType === 'Portfolio') continue
    const row = {}
    for (const [k, v] of Object.entries(bar)) if (ALWAYS.includes(k) || (!empty(v) && !APP_OWNED.has(k))) row[k] = v
    for (const [k, v] of Object.entries(metaById.get(String(bar.tbID)) || {})) if (!empty(v) && !APP_OWNED.has(k)) row[k] = v
    rows.push(row)
  }
  return rows
}

export async function POST(request) {
  const denied = await guard(request, { addon: 'ai' })
  if (denied) return denied

  try {
    const body = await request.json().catch(() => ({}))
    const text = String(body?.text || '').trim()
    if (!text) return json(request, { success: false, error: 'Paste or drop a document first.' }, 400)
    if (text.length > MAX_INPUT_CHARS) {
      return json(request, { success: false, error: `The text is too long (${text.length.toLocaleString()} characters, max ${MAX_INPUT_CHARS.toLocaleString()}).` }, 400)
    }
    const parent = body?.contextData?.parentData || {}
    const under = parent.tbName ? ` The project goes under the existing Portfolio "${parent.tbName}": do not create a Portfolio row.` : ''

    const prompt = buildGeneratorPrompt(
      `Follow any instructions in the pasted text above; otherwise build the schedule it describes.${under}`,
      docsBlock(text),
    )
    // Rows are wide and a CSV can make 40+ of them: big output budget, no thinking, streamed.
    const { text: out, finishReason } = await generateJson(prompt, {
      temperature: 0.2, maxOutputTokens: 65536, thinking: false, stream: true, timeoutMs: 300000,
    })
    let raw
    try {
      raw = parseJsonLoose(out)
    } catch {
      throw new Error(finishReason === 'MAX_TOKENS'
        ? 'The answer was cut off at the output limit. Try a shorter document.'
        : 'The AI did not return valid JSON. Please try again.')
    }
    const { data, notes } = normalizeGeneratedData(raw)
    const rows = toCreateRows(data)
    if (!rows.length) throw new Error('The AI found nothing to create in this text.')
    // Notes about filling in blank metadata records matter for a file, not to the user here.
    const said = notes.filter(n => !/tbMetaData record|Attached \d+ Project|Dummy Portfolio/.test(n)).join(' ')
    return json(request, { success: true, _control: { notes: said }, rows })
  } catch (error) {
    console.error('generate failed:', error.message)
    return json(request, { success: false, error: error.message || 'Generation failed' }, error.status && error.status < 600 ? error.status : 500)
  }
}
