// Prompt for /api/ai/rewrite: AI Do's rewriteField action (tbrunp scripts/aido/actions.js) sends the text
// already in one field and the user's instruction; the app saves what comes back over the field.

export const MAX_REWRITE_CHARS = 20000
export const DEFAULT_INSTRUCTION = 'Correct spelling, grammar and punctuation only. Keep the wording, meaning, order and length.'

const PRODUCTS = { AB: 'Agilebars', TB: 'Timebars', CB: 'Costbars' }

export function buildRewritePrompt({ text, instruction, label, product }) {
  return [
    `You edit one field of a project record in ${PRODUCTS[product] || 'Timebars'}, a project scheduling app. The field is "${String(label || 'Text').slice(0, 80)}".`,
    `Instruction: ${String(instruction || '').trim().slice(0, 500) || DEFAULT_INSTRUCTION}`,
    '',
    'Rules:',
    '- Keep every fact, name, number, date and ID exactly as written. Never add facts.',
    '- Write in the same language as the text.',
    '- Output only the new text: no preface, no quotes, no notes about what you changed.',
    '- Markdown: paragraphs separated by a blank line; "- " for bullet points; **bold** only where the text had emphasis. Keep headings ("## ") and tables ("| a | b |" rows) the text already has.',
    '',
    'TEXT:',
    String(text).slice(0, MAX_REWRITE_CHARS),
  ].join('\n')
}
