// Scoring rules for the AI Do model test (tools/aiDoEval.mjs). Pure, so tests/aido-eval-score.mjs
// can check them without calling a model.

const norm = (v) => String(v ?? '').trim().toLowerCase()

/** Does one value the model sent match the expected one? */
export function valueMatches(expected, actual) {
  if (expected && typeof expected === 'object' && !Array.isArray(expected) && 're' in expected) {
    return new RegExp(expected.re, 'i').test(String(actual ?? '').trim())
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) return false
    const left = actual.map(norm)
    return expected.every(e => { const i = left.indexOf(norm(e)); if (i < 0) return false; left.splice(i, 1); return true })
  }
  if (typeof expected === 'number') return Number(actual) === expected
  if (typeof expected === 'boolean') return actual === expected || norm(actual) === String(expected)
  return norm(expected) === norm(actual)
}

/** Every expected param present and matching (other params are ignored). */
export function callMatches(exp, got) {
  if (!got || got.action !== exp.action) return false
  return Object.entries(exp.params || {}).every(([k, v]) => valueMatches(v, (got.params || {})[k]))
}

function planMatches(expected, calls) {
  if (calls.length !== expected.length) return false
  return expected.every((e, i) => callMatches(e, calls[i]))
}

/**
 * @param {object} c     a case from cases.json
 * @param {object} resp  the /api/ai/do response
 * @returns {{ pass: boolean, why: string }}
 */
export function scoreCase(c, resp) {
  if (!resp || resp.success === false) return { pass: false, why: `error: ${resp?.error || 'no response'}` }
  const calls = resp.calls || []
  const got = resp.ask ? `asked "${resp.ask.question}"` : calls.length ? calls.map(x => `${x.action}(${JSON.stringify(x.params)})`).join(' ; ') : 'reply only'
  if (c.ask) return resp.ask ? { pass: true, why: got } : { pass: false, why: `should ask which one; got ${got}` }
  if (resp.ask) return { pass: false, why: `asked back when it should act: ${resp.ask.question}` }
  if (c.replyOnly) return calls.length ? { pass: false, why: `should only reply; got ${got}` } : { pass: true, why: 'reply only' }
  const plans = c.anyOf || [c.expect]
  return plans.some(p => planMatches(p, calls)) ? { pass: true, why: got } : { pass: false, why: `got ${got}` }
}
