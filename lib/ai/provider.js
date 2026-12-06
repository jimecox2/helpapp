// Which AI model a route uses, chosen on the server by environment variable (no rebuild):
//   AI_MODEL_<ROUTE>   e.g. AI_MODEL_DO=claude-haiku-5-5 for /api/ai/do
//   AI_MODEL           every route that uses this file
//   default            GEMINI_MODEL (lib/ai/gemini.js)
// A model id starting "claude-" goes to Anthropic (lib/ai/claude.js, key ANTHROPIC_API_KEY),
// anything else to Google (lib/ai/gemini.js, key GEMINI_API_KEY).
// Prices are for the cost line in the AI Do model test (tools/aiDoEval.mjs); USD per 1M tokens,
// standard paid tier, checked 6 Dec 2026. Update them when the providers change their prices.
import { generate as geminiGenerate, GEMINI_MODEL } from './gemini.js'
import { generate as claudeGenerate } from './claude.js'

export const PRICES = {
  'gemini-2.5-flash': { input: 0.30, output: 2.50 },
  'gemini-2.5-flash-lite': { input: 0.10, output: 0.40 },
  'gemini-3-flash-preview': { input: 0.50, output: 3.00 },
  'gemini-3.1-flash-lite': { input: 0.25, output: 1.50 },
  'gemini-3.5-flash': { input: 1.50, output: 9.00 },
  'claude-haiku-5-5': { input: 0.10, output: 0.50 },
  'claude-sonnet-5-5': { input: 2.00, output: 10.00 },
  'claude-opus-5-5': { input: 4.00, output: 20.00 },
}

export function modelFor(route) {
  const key = `AI_MODEL_${String(route).toUpperCase().replace(/[^A-Z0-9]/g, '_')}`
  return (process.env[key] || process.env.AI_MODEL || GEMINI_MODEL).trim()
}

export const isClaude = (model) => String(model).startsWith('claude-')

export function generateWith(model, opts) {
  return isClaude(model) ? claudeGenerate({ ...opts, model }) : geminiGenerate({ ...opts, model })
}

/** Dollars for one call, or null when the model has no price here. */
export function costOf(model, usage) {
  const p = PRICES[model]
  if (!p || !usage) return null
  return (usage.input * p.input + usage.output * p.output) / 1e6
}
