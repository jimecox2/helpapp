// Which AI model a route uses. Set in code, in ROUTE_MODELS below (Jim, 6 Dec 2026: Gemini 2.5 Flash
// for now, no .env variables). A route not listed uses GEMINI_MODEL (lib/ai/gemini.js).
// A model id starting "claude-" goes to Anthropic (lib/ai/claude.js, key ANTHROPIC_API_KEY),
// anything else to Google (lib/ai/gemini.js, key GEMINI_API_KEY).
// Prices: lib/ai/prices.js.
import { generate as geminiGenerate, GEMINI_MODEL } from './gemini.js'
import { generate as claudeGenerate } from './claude.js'

export const ROUTE_MODELS = {
  do: GEMINI_MODEL,
  rewrite: GEMINI_MODEL,
  'portfolio-review': GEMINI_MODEL,
  'size-cards': GEMINI_MODEL,
}

export function modelFor(route) {
  return ROUTE_MODELS[route] || GEMINI_MODEL
}

export const isClaude = (model) => String(model).startsWith('claude-')

export function generateWith(model, opts) {
  return isClaude(model) ? claudeGenerate({ ...opts, model }) : geminiGenerate({ ...opts, model })
}

export { PRICES, costOf } from './prices.js'
