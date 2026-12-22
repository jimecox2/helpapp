// List prices of the AI models, USD per 1M tokens, standard paid tier, checked 6 Dec 2026. Pure. Update them when the
// providers change their prices. Used by the AI Do model test (tools/aiDoEval.mjs) and the staff cost view on /usage.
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

/** Dollars for one call, or null when the model has no price here. */
export function costOf(model, usage) {
  const p = PRICES[model]
  if (!p || !usage) return null
  return (usage.input * p.input + usage.output * p.output) / 1e6
}
