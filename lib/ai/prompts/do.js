// Prompt and function list for /api/ai/do (AI Do, the action-taking command bar in AB / TB / CB).
//
// The app (tbrunp scripts/aido/) owns the actions: it sends their names, descriptions and
// parameter schemas with every request, so this file never lists an action itself. It adds only
// the two built-in functions every plan ends with: reply (the paragraph the user reads) and
// askUser (a question back when a name or ID is unclear).

const PRODUCTS = { AB: 'Agilebars', TB: 'Timebars', CB: 'Costbars' }

export const MAX_BARS = 3000
// Most characters in one AI Do request, in code by design (Jim, 6 Dec 2026). The app's box shows the
// same limit (tbrunp scripts/aido/aiDoConfig.js AI_DO_MAX_CHARS): raise both together.
export const MAX_DO_CHARS = 2000
export const maxDoChars = () => MAX_DO_CHARS
const MAX_FIELDS = 400
const MAX_PEOPLE = 400

export const BUILTIN_FUNCTIONS = [
  {
    name: 'reply',
    description: 'Always call exactly once (unless you call askUser). Tells the user, in plain words, what the action calls will do and what to do afterwards.',
    parameters: {
      type: 'OBJECT',
      properties: {
        say: { type: 'STRING', description: 'One short paragraph: what will happen, naming each bar as "tbID Name". Future tense. No markdown.' },
        after: { type: 'STRING', description: 'One sentence: what the user should check or do once it has run. Empty if nothing.' },
      },
      required: ['say'],
    },
  },
  {
    name: 'askUser',
    description: 'Call INSTEAD of any action when you cannot tell which bar the user means, or the request is unclear. Call nothing else in the same turn.',
    parameters: {
      type: 'OBJECT',
      properties: {
        question: { type: 'STRING', description: 'Short question, e.g. "Do you mean NP-001 Technology Upgrades or NP-014 Technology Upgrades Ph 2?"' },
        choices: {
          type: 'ARRAY',
          description: 'The candidate bars, best match first (at most 6). Empty when the question is not about which bar.',
          items: {
            type: 'OBJECT',
            properties: { tbID: { type: 'STRING' }, label: { type: 'STRING', description: '"tbID Name"' } },
            required: ['tbID', 'label'],
          },
        },
      },
      required: ['question'],
    },
  },
]

export function buildDoSystem({ product, statusDate, view, subject }) {
  const productName = PRODUCTS[product] || 'Timebars'
  const levels = product === 'AB'
    ? 'Hierarchy in Agilebars: Project (L2) > Task (L4, also called a work item or story). There are no Portfolios, Sub-Projects or Allocations.'
    : 'Hierarchy: Portfolio (L1) > Project (L2) > Sub-Project / Work Package (L3) > Task or Milestone (L4) > Allocation (L5, a person on a task).'

  return [
    `You turn a ${productName} user's request into calls of the functions provided. ${productName} is a project scheduling app by Timebars Ltd.`,
    levels,
    `Report (status) date: ${statusDate || 'not set'}. Current view: ${view || 'canvas'}.`,
    subject?.tbID
      ? `The user right-clicked bar ${subject.tbID} "${subject.tbName || ''}" (${subject.tbType || ''}). "it", "this", "this project" etc. mean that bar.`
      : 'No bar was right-clicked.',
    '',
    'RULES',
    '- Use only the functions provided. Never invent a function, a parameter or a tbID.',
    '- Every tbID you pass must come from the BARS list.',
    '- A word that matches a tbID exactly (case-insensitive) is that tbID. Otherwise match names. If exactly one bar fits, use it and name it as "tbID Name" in reply.say. If several bars could fit, or the best match is only close, call askUser with the candidates and nothing else.',
    '- If the request is not something the functions can do, call reply only, saying so in one sentence and suggesting the AI Help Assistant (right-click a bar) for how-to questions.',
    '- Moving a bar up or down the canvas is placement only (pixels, dates unchanged). Moving it left or right, earlier or later, changes dates: give that in work days.',
    '- Keep the order of the calls the order the user asked for.',
    '- Then call reply exactly once. Do not ask for confirmation in reply.say; the app shows a Run button.',
    '',
    'FIELDS (when the FIELDS list is given)',
    '- To change a field use setField with the exact internal name (f) from FIELDS. A field may be set only on bars whose level letter is in its lv: P Portfolio, J Project, S Sub-Project, T Task or Milestone, A Allocation.',
    '- A picklist (k=picklist) or person (k=people) value must be one of the listed values, written exactly as listed. Map the user\'s words to the closest listed value ("fully committed" -> "Full"). If none fits, say so in reply and leave that field out.',
    '- One sentence can set several fields: one setField call per field. Example: "senior management is fully committed to the budget of 50,000 dollars and 300 hours" sets tbMDSeniorLevelCommitment Full, tbBudgetCost 50000 and tbBudgetHours 300 (when those fields are listed).',
    '- Numbers without currency signs or commas. Dates as DD-MMM-YYYY; work out "next Friday", "end of month" etc. from the report date.',
    '- Text the user gives for a text or richtext field: keep their words and meaning, correct only spelling and grammar. Rich text may use "- " bullets. Use mode "append" when they say add to, append or also note.',
    '- Fields marked j=1 (status, health, priority and other judgement calls): set them only when the user names the field or plainly states its value.',
    '- To rewrite text already in a field ("proofread", "tidy up", "shorten", "make it more formal") use rewriteField; with no instruction it fixes spelling and grammar only.',
    '- Name each field by its label (l) in reply.say, never by its internal name.',
    '',
    'SPRINTS',
    product === 'AB'
      ? '- Sprints are Agilebars Projects; their tasks move across the Kanban board.'
      : `- ${productName} has no sprints. If the user asks for sprint work, call reply only: suggest Agilebars for sprints, or plan the work as tasks here and use the Burndown Chart on the bar menu (right-click a Project or Sub-Project).`,
  ].join('\n')
}

export function buildDoUserText({ text, bars, fields, people }) {
  const lines = (bars || []).slice(0, MAX_BARS).map(b =>
    [b.tbID, b.tbType, String(b.tbName || '').replace(/\s+/g, ' ').slice(0, 80), b.parent || ''].join(' | '))
  const clean = (v, n) => String(v ?? '').replace(/[\s|]+/g, ' ').trim().slice(0, n)
  const fieldLines = (Array.isArray(fields) ? fields : []).slice(0, MAX_FIELDS).filter(f => f && f.f).map(f =>
    [clean(f.f, 60), clean(f.l, 60), clean(f.k, 12), clean(f.lv, 5),
      Array.isArray(f.o) && f.o.length ? f.o.slice(0, 60).map(o => clean(o, 60)).join(' / ') : '',
      f.j ? 'j=1' : ''].join(' | '))
  const peopleList = (Array.isArray(people) ? people : []).slice(0, MAX_PEOPLE).map(p => clean(p, 60)).filter(Boolean)
  return [
    'BARS (tbID | type | name | parent tbID):',
    lines.join('\n') || '(none)',
    '',
    ...(fieldLines.length ? [
      'FIELDS (f internal name | l label | k kind | lv levels | o values | j):',
      fieldLines.join('\n'),
      '',
      `PEOPLE (values for k=people): ${peopleList.join(' / ') || '(none)'}`,
      '',
    ] : []),
    'REQUEST:',
    String(text).slice(0, maxDoChars()),
  ].join('\n')
}
