// AI route /api/ai/do: the planner behind AI Do, the action-taking command bar in AB / TB / CB.
// The app (tbrunp scripts/aido/aiDoBar.js) calls it at /ai/do. Contract: lib/ai/contract.md.
//
// This route only PLANS. It turns the user's words into calls of the actions the app sent, plus a
// short paragraph. The app checks every call, shows the paragraph with a Run button and runs the
// actions itself in the browser (the data lives in the browser's IndexedDB, not here).
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'
import { planDo } from '@/lib/ai/doPlan'

export const dynamic = 'force-dynamic'

// The model is AI_MODEL_DO (or AI_MODEL) in the server environment; see lib/ai/provider.js.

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

  try {
    const { response } = await planDo(body)
    return json(request, response)
  } catch (e) {
    if (e.name !== 'DoInputError') console.error('ai/do error:', e)
    const status = e.status || 500
    return json(request, { success: false, error: e.message || 'AI Do failed.' }, status)
  }
}
