// create-wbs mode "wpFromFile" (Jim, 19 Dec 2026; plan tbrunp
// docsOtherNew/Plan_AI_Create_Scope_And_Resource_Loaded_WBS.md, section 2.1): Build the WBS from a
// file. The scope / estimate document drives the bars; the Project's fields are background only.
// The app sends one Work Package group at a time when the file is big, sizes Task durations and
// Generic allocations itself (tbrunp scripts/ai/aiCreateWbsFromFile.js), and saves after a preview.
// Test: npm run test:wbs-file
import { LINK_RULE, LINK_JSON } from './links.js'

export const FILE_MAX_ROWS = 150

const oneLine = (v) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

/**
 * @param {string} text          the document(s) ("--- Document: name ---" blocks) and the user's notes
 * @param {object} contextData   { parentData, statusDate, childrenSummary, wbsFields, batch: { index, count } }
 */
export function constructFilePrompt(text, contextData = {}) {
  const parent = contextData.parentData || {}
  const core = contextData.wbsFields?.core || {}
  const background = ['tbMDDescription', 'tbMDObjectivesAndScope', 'tbMDImplementationApproach']
    .map(f => oneLine(core[f])).filter(Boolean).map(t => `- ${t.slice(0, 1500)}`).join('\n') || '(none)'
  const existing = (contextData.childrenSummary?.items || [])
    .map(c => `- ${c.tbID}: ${c.tbName} (${c.tbType})`).join('\n') || '(none)'
  const batch = contextData.batch && contextData.batch.count > 1
    ? `\nThis is part ${contextData.batch.index} of ${contextData.batch.count} of a large document: build ONLY the
items in the text below; the other parts are built in their own calls.\n`
    : ''

  return `You are an expert Project Scheduler turning an organisation's SCOPE OF SUPPLY / ESTIMATE into a
Work Breakdown Structure. The document was written by their business development or estimating
department (a contract scope or an internal estimate). It is the ONLY source of the work.
${batch}
PROJECT (new rows go under it):
- Project ID: ${parent.tbID || ''}
- Name: ${parent.tbName || ''}
- Start: ${parent.tbStart || ''}   Finish: ${parent.tbFinish || ''}
- Status/Report Date (treat as today): ${contextData.statusDate || ''}

PROJECT BACKGROUND (for names and phase order ONLY - never create a row from it):
${background}

EXISTING CHILDREN OF THE PROJECT (do not duplicate these):
${existing}

THE DOCUMENT AND THE USER'S NOTES:
"""
${text}
"""

HOW TO BUILD IT:
1. Every scope item in the document becomes a row. Do NOT invent work, merge items or drop items.
   A group / section / heading / top-level WBS code becomes a Work Package (tbType "Sub-Project",
   parent = the Project ID). Its items become Tasks (tbType "Task", parent = that Work Package).
   Items with no group go under one Work Package named after the document section they are in.
2. A Task lasts at most 20 work days. When one item is clearly longer work (e.g. 300 hours for one
   role), split it into consecutive Tasks named "<item> (part 1)", "(part 2)"...
3. Milestones only when the document lists one or the user's notes ask for one (tbType "Milestone",
   duration 0).
4. Hours and cost - copy, never invent:
   - an hours / effort / man-hours column or figure -> tbBudgetHours on the row that carries it
     (usually the Work Package, sometimes the Task), EXACTLY as written (plain number).
   - a cost / price / amount column or figure -> tbBudgetCost on the row that carries it, exactly.
   - A row with no figure: tbBudgetHours 0 and tbBudgetCost 0.
   - tbWork: your estimate of each Task's share of work in hours (the app uses it to split a Work
     Package budget over its Tasks). Never put cost on an Allocation; create NO Allocations.
5. WBS numbers: a WBS / item number column or numbering goes into tbMDWBS exactly as written (text).
   The item's own wording goes into tbName (under 150 characters, shortened only if longer) and the
   full wording into tbMDWbsDescription.
6. Dates: dd-MMM-yyyy, inside the Project's dates, Work Packages in a logical sequence, Tasks in
   order inside their Work Package. If the Project has no dates, start about 1 month after the
   Status Date.
7. At most ${FILE_MAX_ROWS} rows in this response.
8. ${LINK_RULE}
9. COVERAGE: count the scope items you found in the document and list every one you could not place
   (with a short reason) in _control.coverage.

REQUIRED OUTPUT FORMAT - return ONLY valid JSON:
{
  "_control": {
    "notes": "one sentence on how you read the document",
    "coverage": { "items": 0, "placed": 0, "notPlaced": ["item - reason"] }
  },
  "rows": [
    {
      "tbID": "temporary key, e.g. 'wp1' or 'wp1_t2' - the app assigns the real ID",
      "tbSelfKey2": "parent: the Project ID or a Work Package's temporary key",
      ${LINK_JSON},
      "tbType": "'Sub-Project' | 'Task' | 'Milestone'",
      "tbName": "the item's wording",
      "tbStart": "dd-MMM-yyyy",
      "tbFinish": "dd-MMM-yyyy",
      "tbDuration": "work days as a number (0 for Milestones)",
      "tbWork": "share of work in hours (0 for Work Packages and Milestones)",
      "tbBudgetHours": "hours from the document, else 0",
      "tbBudgetCost": "cost from the document, else 0",
      "tbMDWBS": "the document's WBS / item number, else \\"\\"",
      "tbMDWbsDescription": "the item's full wording from the document",
      "tbMDDescription": "1-2 sentences on the work, for staffing",
      "tbMDNotes": "AI Generated from the scope document",
      "tbMDStatus": "New",
      "tbMDHealth": "Not Assessed"
    }
  ]
}

IMPORTANT:
- Return ONLY valid JSON, no code fences.
- List parents before their children.
- All numeric fields plain numbers (no $ signs, no commas).`
}
