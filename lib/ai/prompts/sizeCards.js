// Prompt for /api/ai/size-cards: AI Do's sizeCards action (tbrunp scripts/aido/actionsSprint.js) sends the
// Agilebars cards to size, the team's finished cards (the reference) and any notes the user pasted
// (Jim, 14 Dec 2026). want "size": a Size picklist value per card; "hours": hours (and the Size they fall in).

export const MAX_CARDS = 60
export const MAX_NOTES_CHARS = 20000

const line = (c) => `- ${String(c.id)}: ${String(c.name || '').slice(0, 150)}${c.description ? ` | ${String(c.description).slice(0, 400)}` : ''}${Number(c.hours) > 0 ? ` | now ${Number(c.hours)} h` : ''}${c.size ? ` | now ${c.size}` : ''}`

export function buildSizeCardsPrompt({ cards = [], history = [], notes = '', sizes = [], bands = {}, want = 'hours' }) {
  const bandText = Object.entries(bands).map(([k, v]) => `${k} = about ${v} h`).join(', ')
  return [
    'You size work items (cards) for an agile team planning a sprint.',
    want === 'size'
      ? `Give each card a Size, one of: ${sizes.join(', ')}.`
      : `Give each card an estimate in hours (whole numbers), and the Size it falls in (${bandText || sizes.join(', ')}).`,
    '',
    'Rules:',
    '- Base sizes on the team\'s finished cards below: similar work, similar size. Follow any sizing rules in the notes.',
    '- A card with little to go on gets the most common size of the finished cards; say so in its reason.',
    '- reason: one short sentence, e.g. "like T-104 (12 h), API work".',
    '',
    `Answer with JSON only: {"cards": [{"id": "<id>", ${want === 'size' ? '"size": "<Size>"' : '"hours": <number>, "size": "<Size>"'}, "reason": "<text>"}]}, one entry per card, same ids.`,
    '',
    'FINISHED CARDS (name | actual hours | Size):',
    history.length ? history.slice(0, 80).map(h => `- ${String(h.name || '').slice(0, 150)} | ${Number(h.hours) || 0} h${h.size ? ` | ${h.size}` : ''}`).join('\n') : '(none)',
    '',
    'NOTES FROM THE USER:',
    String(notes || '').slice(0, MAX_NOTES_CHARS) || '(none)',
    '',
    'CARDS TO SIZE:',
    cards.slice(0, MAX_CARDS).map(line).join('\n'),
  ].join('\n')
}
