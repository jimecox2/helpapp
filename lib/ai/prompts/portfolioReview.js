// Prompt for /api/ai/portfolio-review: AI Do's portfolioAnalysis action (tbrunp scripts/aido/actionsPortfolio.js)
// sends the text of the ticked sections of the Portfolio Status and Balancing Report; the app shows the answer
// and writes it into the Portfolio's (L1) text fields (Jim, 14 Dec 2026).

export const MAX_SECTION_CHARS = 6000
export const MAX_REVIEW_CHARS = 40000

// Answer keys -> the section that feeds them (the app writes a key only when its section was ticked).
export const REVIEW_FIELDS = {
  executiveSummary: 1,
  financialCommentary: 2,
  resourceCommentary: 6,
  decisionsRequired: 9,
  keyRecommendations: 10,
}

export function buildPortfolioReviewPrompt({ portfolio = '', focus = '', sections = [] }) {
  const ticked = new Set(sections.map(s => Number(s.n)))
  const keys = Object.entries(REVIEW_FIELDS).filter(([, n]) => n === 1 || ticked.has(n)).map(([k]) => k)
  let used = 0
  const body = sections.map(s => {
    const text = String(s.text || '').slice(0, MAX_SECTION_CHARS)
    used += text.length
    return used > MAX_REVIEW_CHARS ? '' : `### ${Number(s.n)}. ${String(s.title || '').slice(0, 80)}\n${text}`
  }).filter(Boolean).join('\n\n')
  return [
    `You are a portfolio manager preparing for a portfolio meeting. Portfolio: "${String(portfolio).slice(0, 120)}".`,
    focus ? `The meeting focuses on: ${String(focus).slice(0, 300)}` : '',
    'Below is the text of sections of the Portfolio Status and Balancing Report (numbers, tables flattened to text).',
    '',
    'Rules:',
    '- Use only the facts in the report text. Keep names, numbers and dates exactly as written. Never invent a fact.',
    '- Short and plain: a sentence or two per point, "- " bullets for lists. No headings.',
    '- Say what is going well, what needs attention, and the decisions to raise.',
    '',
    `Answer with JSON only: {"summary": "<3-6 sentence analysis for the meeting>", ${keys.map(k => `"${k}": "<text>"`).join(', ')}}.`,
    '- executiveSummary: the overall picture for executives. financialCommentary: budget, forecast and benefits.',
    '- resourceCommentary: capacity and demand. decisionsRequired: decisions the meeting must take, as bullets.',
    '- keyRecommendations: recommended actions, as bullets. Leave out a key you were not asked for.',
    '',
    'REPORT:',
    body,
  ].filter(s => s !== '').join('\n')
}
