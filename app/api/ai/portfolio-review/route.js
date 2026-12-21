// AI route /api/ai/portfolio-review: written analysis of the ticked sections of the Portfolio Status and
// Balancing Report (AI Do portfolioAnalysis, tbrunp scripts/aido/actionsPortfolio.js). Contract: lib/ai/contract.md.
// Request { portfolio, focus?, sections: [{ n, title, text }], product? }
// -> { success, analysis: { summary, executiveSummary, financialCommentary?, ... }, metadata: { model } }.
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { generateWith, modelFor } from '@/lib/ai/provider'
import { parseJsonLoose } from '@/lib/ai/json'
import { buildPortfolioReviewPrompt, REVIEW_FIELDS } from '@/lib/ai/prompts/portfolioReview'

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
  const { portfolio = '', focus = '', sections = [] } = body || {}
  const list = Array.isArray(sections) ? sections.filter(s => s && String(s.text || '').trim()) : []
  if (!list.length) return json(request, { success: false, error: 'Missing required field: sections (with text)' }, 400)

  const model = modelFor('portfolio-review')
  try {
    const result = await generateWith(model, {
      contents: [{ role: 'user', parts: [{ text: buildPortfolioReviewPrompt({ portfolio, focus, sections: list }) }] }],
      generation: { temperature: 0.2, maxOutputTokens: 8192, responseMimeType: 'application/json' },
    })
    const parsed = parseJsonLoose(result.text)
    const ticked = new Set(list.map(s => Number(s.n)))
    const analysis = { summary: String(parsed.summary || '').trim() }
    for (const [key, n] of Object.entries(REVIEW_FIELDS)) {
      if ((n === 1 || ticked.has(n)) && String(parsed[key] || '').trim()) analysis[key] = String(parsed[key]).trim()
    }
    if (!analysis.summary && !analysis.executiveSummary) return json(request, { success: false, error: 'The AI returned no analysis. Try again.' }, 502)
    return json(request, { success: true, analysis, metadata: { model } })
  } catch (e) {
    console.error('ai/portfolio-review error:', e)
    return json(request, { success: false, error: e.message || 'Portfolio review failed.' }, e.status || 500)
  }
}
