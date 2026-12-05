// Forgiving JSON parse for model output, shared by the /api/ai/* routes (it used to be copied into
// each route). Strips markdown fences and trailing commas, and as a last resort keeps the complete
// rows of a response that was cut off mid-row (the model hit its output limit), so one long answer
// still creates what it did finish instead of failing.

export function parseJsonLoose(text) {
  const cleaned = String(text ?? '')
    .replace(/```json\s*([\s\S]*?)```/gi, '$1')
    .replace(/```([\s\S]*?)```/g, '$1')
    .trim()
  try { return JSON.parse(cleaned) } catch { /* next */ }
  const noTrailingCommas = cleaned.replace(/,\s*([}\]])/g, '$1')
  try { return JSON.parse(noTrailingCommas) } catch { /* next */ }
  const first = cleaned.indexOf('{')
  const last = cleaned.lastIndexOf('}')
  if (first !== -1 && last > first) {
    try { return JSON.parse(cleaned.slice(first, last + 1)) } catch { /* next */ }
  }
  const salvaged = salvageTruncatedRows(cleaned)
  if (salvaged) {
    try { return JSON.parse(salvaged) } catch { /* fall through */ }
  }
  throw new Error('Model output was not valid JSON.')
}

// Root object -> arrays of row objects ({"rows":[{...}]} or {"tbTimebars":[...],"tbMetaData":[...]}).
// Walk the text tracking strings and depth; a row object closing brings the depth back to 2. Cut
// after the last such row and close the open array and the root.
export function salvageTruncatedRows(text) {
  const start = text.indexOf('{')
  if (start === -1) return null
  let depth = 0, inStr = false, esc = false, lastRow = -1
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (inStr) {
      if (esc) esc = false
      else if (ch === '\\') esc = true
      else if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') { inStr = true; continue }
    if (ch === '[' || ch === '{') depth++
    else if (ch === ']' || ch === '}') {
      depth--
      if (depth === 0) return null // the whole object closed: a plain parse should have worked
      if (depth === 2 && ch === '}') lastRow = i
    }
  }
  if (lastRow === -1) return null
  return text.slice(0, lastRow + 1) + ']}'
}

// The shape every route has always answered with when the text would not parse.
export function parseOrRaw(text) {
  try { return parseJsonLoose(text) } catch { return { error: 'Failed to parse JSON', rawResponse: text } }
}
