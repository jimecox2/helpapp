# AI routes contract (`/api/ai/*`)

The Timebars apps (AB / TB / CB, repo tbrunp) call these routes through their own nginx at `/ai/<route>`
(`scripts/ai/aiAuth.js`, `aiFetch`). Request and response JSON are shared with the app: change both sides
together and update this file.

Every route: `POST`, JSON body, `Authorization: Bearer <Strapi JWT>`, checked by `lib/ai/guard.js`
(size cap, per-IP rate limit, Strapi login, add-on, and for AI routes the organisation's AI credits: **429**
with a sentence to show when they are used up; Jim 21 Dec 2026, `lib/usage`). Errors come back as `{ error }` (guard) or
`{ success: false, error }` with a 4xx/5xx status. `GET` answers 405.

| Route | App caller | Purpose |
|---|---|---|
| `do` | `scripts/aido/aiDoBar.js` | AI Do: plan actions from the user's words (below) |
| `help` | `scripts/ai/askHelp.js` | AI Help Assistant: answer from the help files |
| `create-project` | `scripts/ai/aiCreateProject.js`, `aiCreateUpdateFields.js` | Projects under a Portfolio; Project charter fields |
| `create-wbs` | `scripts/ai/aiCreateWbs.js` | Work Packages, Tasks, Milestones, Risks. `contextData.wbsFields` `{ core, supporting, sizing }` and, for `taskChildren`, `contextData.projectFields` `{ tbID, tbName, core }`: the bar's fields as plain text, picked by tbrunp `scripts/ai/aiCreateWbsFields.js`, labelled in `lib/ai/prompts/wbsFields.js` (Jim, 18 Dec 2026). Without them (an older app) the prompt uses `parentData` Description and Objectives and Scope. `contextData.writeScope: true` (`wpChildren` only, Jim 19 Dec 2026): the answer also has `scopeSummary` (plain text) for Objectives and Scope. Mode `wpFromFile` (Build the WBS from a file): `userAsk` = the file(s) and notes, `contextData.batch { index, count }`; rows carry `tbBudgetHours` / `tbBudgetCost` from the file and `_control.coverage { items, placed, notPlaced[] }`; prompt `lib/ai/prompts/wbsFromFile.js` |
| `staff-tasks` | `scripts/ai/aiCreateStaffing.js`, `scripts/ai/aiCreateGenericAllocs.js` | People on Tasks. `mode: "generic"` (Jim, 19 Dec 2026): request `tasks` (with `hours`), `roles` (Generic pool), `userAsk`; answer `assignments: [{ taskID, roles: [tbResID], hours, reason }]`; the app sizes the allocations (`scripts/ai/aiCreateSizing.js`). Prompt `lib/ai/prompts/staffGeneric.js` |
| `resource-plan` | `scripts/ai/aiCreateResourcePlan.js` | Generic-role resource plan under a Project (L2) or Work Package (L3). Request: `projectData`, `resourcePool`, `level` (`Project` or `Sub-Project`), `userAsk` (what the plan should be based on; may be empty: the fields are used), `keyText` (the row's text fields, plain, each capped) |
| `bcase` | `scripts/ai/timebars-gemini-bcase.js` | Business case fill |
| `generate` | `scripts/ai/aiCreateFromDocument.js` | AI Create, L1 "Project from a document" (below) |
| `samples` (GET) | `scripts/ai/aiCreateInput.js` | "Insert sample": files in `public/projectArtifacts` (below) |
| `publish-alert` | `scripts/tbAutoAlert.js` | Alerts after a publish (no AI call) |
| `trend-capture` | `scripts/tbTrendCapture.js` | Project trends: store a snapshot of a published pubset (no AI call, below) |
| `trend-numbers` (GET) | `scripts/tbTrendCapture.js` | Project trends: the Project Numbers that already have trend history (below) |
| `usage` (GET) | `scripts/ai/aiAuth.js` | The organisation's allowances: `{ meters: [{ key, label, used, limit, percent, warn, full }], warning }` (`warning` = a sentence at 80 % or more, else null) |

Shared Gemini client: `lib/ai/gemini.js` (model, key in header, errors, `stream` for long JSON), shared
JSON parser: `lib/ai/json.js`. Every route uses both (5 Dec 2026).

Gone (Jim, 4 Dec 2026): `/api/generate` (the AI Generator page) became `generate` here. `/api/chat` (AI Ask
by Guide, Ollama) is switched off and answers 410; on-prem / air-gapped AI is a parked todo.

## `do`

Request:

```json
{
  "v": 1,
  "text": "add 5 blank tasks to NP-001 and move it down 300px",
  "product": "TB",
  "statusDate": "04-Dec-2026",
  "view": "canvas",
  "subject": { "tbID": "NP-001", "tbType": "Project", "tbName": "Technology Upgrades" },
  "bars": [{ "tbID": "NP-001", "tbType": "Project", "tbName": "Technology Upgrades", "parent": "PF-01" }],
  "actions": [{ "name": "addTasks", "description": "…", "parameters": { "type": "object", "properties": {} } }]
}
```

- `actions` is the app's action list (`scripts/aido/actions.js`, plain JSON Schema). The app is the only master
  of what can run; this route never lists an action itself. At most 60; names `reply` and `askUser` are reserved.
- `bars`: compact list for name to ID matching, at most 3000 used. Bars of the right-clicked project (at most 600)
  also carry `start`, `finish`, `pct`, `pred`, `owner`, `sub` (progress notes, predecessor suggestions) and `m`, the scheduling rule
  the bar follows (tbrunp `scripts/aido/scheduleMode.js`: A allocation, E hours from allocations, M hours by hand, R from the
  bars under it, K milestone; Jim, 13 Dec 2026). `text`: at most `MAX_DO_CHARS` (2000,
  `lib/ai/prompts/do.js`) characters; longer gives 400. The app's box shows the same limit (tbrunp
  `scripts/aido/aiDoConfig.js`): raise both together.
- `fields` (optional): the fields AI may set, from tbrunp `scripts/aido/fieldCatalogue.js`:
  `[{ "f": "tbMDStatus", "l": "Status", "k": "picklist", "lv": "PJS", "o": ["Active", "On Hold"], "j": 1 }]`.
  `k` is picklist | people | date | number | text | richtext; `lv` the levels it shows on (P Portfolio, J Project,
  S Sub-Project, T Task, A Allocation; from tbCoreReport); `j` = set only when the user names it. At most 400 used.
  `people` (optional): Human names for `k=people` fields, at most 400 used.
- The model is `ROUTE_MODELS.do` in `lib/ai/provider.js` (code, not env; `gemini-2.5-flash`). `metadata.model` says
  which one answered.

Response:

```json
{
  "success": true,
  "say": "I'll add 5 blank Tasks under NP-001 Technology Upgrades …",
  "after": "Name the new tasks, then add people with AI Create.",
  "calls": [{ "action": "addTasks", "params": { "parentID": "NP-001", "count": 5 } }],
  "ask": null,
  "metadata": { "model": "gemini-2.5-flash" }
}
```

When the bar is unclear: `calls` is empty and `ask` is `{ "question": "...", "choices": [{ "tbID", "label" }] }`.
The app resends the request with the user's choice added to `text`.
Calls to names the app did not send are dropped and listed in `dropped`. The app still validates every call.

## `rewrite`

Called by AI Do's `rewriteField` action when the user presses Run, once per bar.

Request: `{ "text": "<the field's text, markdown-lite>", "instruction": "make it shorter", "label": "Executive Summary", "product": "TB" }`.
`instruction` empty = spelling, grammar and punctuation only. `text` at most 20000 characters.

Response: `{ "success": true, "text": "<new text: paragraphs and - bullets>", "metadata": { "model": "gemini-2.5-flash" } }`.

## `portfolio-review`

Called by AI Do's `portfolioAnalysis` action (Costbars) when the user presses Run.

Request: `{ "portfolio": "A004 Digital Workplace", "focus": "budget and risks", "sections": [{ "n": 1, "title": "Executive Summary", "text": "..." }], "product": "CB" }`.
`n` is the report section (1 to 10). Each section's text is cut to 6000 characters, 40 000 in all.

Response: `{ "success": true, "analysis": { "summary", "executiveSummary", "financialCommentary"?, "resourceCommentary"?, "decisionsRequired"?, "keyRecommendations"? }, "metadata": { "model" } }`.
A field comes back only when its section was sent (2, 6, 9, 10; the executive summary always). The app writes
them into the Portfolio's text fields.

## `size-cards`

Called by AI Do's `sizeCards` action (Agilebars) before Run, to show the sizes it would write.

Request: `{ "cards": [{ "id", "name", "description"?, "hours"?, "size"? }], "history": [{ "name", "hours", "size"? }], "notes": "<pasted text>", "sizes": ["Small", "Medium", "Large", "Huge"], "bands": { "Small": 4 }, "want": "size" | "hours", "product": "AB" }`.
At most 60 cards.

Response: `{ "success": true, "cards": [{ "id", "hours"?, "size", "reason" }], "metadata": { "model" } }`.
`hours` only when `want` is `hours`; `size` is one of `sizes` or empty. Unknown ids are dropped.

## `generate`

Request: `{ "text": "<pasted or dropped documents>", "contextData": { "parentData": { "tbID", "tbName", "tbType" }, "statusDate" } }`
(`text` at most 200 000 characters).

Response: `{ "success": true, "_control": { "notes": "..." }, "rows": [ ... ] }`, the AI Create row shape:
tb* and tbMD* fields in one flat row, sparse, `tbID` a throwaway key, `tbSelfKey2` the parent's key. One L2
Project with its Sub-Projects, Tasks, Milestones and Risks (Task + `tbSubType` "Risk", picklists already fixed).
No Portfolio row: the app puts the Project under the L1 it ran from. Errors: `{ "success": false, "error" }`.

## `samples`

`GET /ai/samples` → `{ "success": true, "files": [{ "name": "Project_Charter.md", "type": "md", "size": 4120 }] }`.
`GET /ai/samples?file=<name>` → the file (text for md / csv / txt, bytes for xlsx); a name not in the list is 404.

## `trend-capture`

Project trends (Jim, 15 Dec 2026). Only when the server has `TREND_ENABLED=true` (otherwise 404). No AI call and
no project data in the request: Cloud reads the published pubset with the user's login and writes the snapshot to
the trend Strapi (`lib/trend/`).

Request:

```json
{ "pubsetId": 7, "statusDate": "21-Sep-2026", "includeL5": false, "label": "November month end" }
```

`statusDate` is only compared: the report date is the one in the published `tbadminpanel`. `label` is optional
(100 characters). Cloud reads the published `tb`, `tbmdjoined`, `tbadminpanel` and `tbbaseline` (field version 3: each
Project's baseline history, BL01 to BLnn: set on, by, note, dates, totals). Field version 4 (Jim, 16 Dec 2026): each
Project is keyed by its Project Number (`tbMDProjectNumber`, trimmed, upper case); a Project with no number, or with a
number used twice in the pubset, is left out with its bars (`skipped`). Field version 5 (Jim, 17 Dec 2026): each Project
row adds `finish_milestone_id`, `_name`, `_date`, `_baseline`, `_variance_days` and `bars_after_finish` (the latest
milestone under the Project named with "finish" and "project" / "proj" or "contract" / "cont"; empty when there is none).
Answer:

```json
{ "status": "captured", "snapshotId": "k3j…", "reportDate": "2026-09-21", "barCount": 23, "bytes": 60123, "keptLabelled": 0,
  "projects": [{ "number": "PNX001", "name": "Office Move" }],
  "skipped": [{ "tbId": "P2", "name": "Copy of Office Move", "number": "", "reason": "missing" }] }
```

`status` is `captured` (new) or `replaced` (an unlabelled snapshot of the same pubset and report date was
replaced; labelled ones are kept, `keptLabelled` counts them). Errors `{ error }`: 400 bad body, 403 the pubset
cannot be read with this login, 409 Trend not ticked on the pubset (or Strapi lacks `trend_capture`), 409 with
`reportDateBehind: [{ number, name, lastReportDate }]` and `reportDate` when a Project already has a live snapshot with a
later report date (Jim, 17 Dec 2026; per Project Number, nothing saved; `lastReportDate` of `trend-numbers` lets the app
show it before Capture), 422 no report
date, no bars, or no Project with its own Project Number (with `skipped`), 502 / 503 Strapi or the trend store.

## `trend-numbers`

GET, no body (Jim, 16 Dec 2026). The Project Numbers with trend history in the caller's organisation (their Customer
ID; without one, pubsets they own), each with the name it was last captured under. The app locks them and warns when a
number comes back under another name.

```json
{ "numbers": [{ "number": "PNX001", "name": "Office Move", "lastReportDate": "2026-09-21" }],
  "snapshotsLeft": 37, "snapshotsWarning": null, "snapshotsFull": false }
```

`snapshotsLeft` (Jim, 21 Dec 2026): snapshots the organisation may still keep (null = no limit or not known);
`snapshotsWarning` a sentence at 80 %; `snapshotsFull` true when a capture would be refused. `trend-capture` answers
429 `{ error, limit: 'snapshots' }` when full, and its success answer carries `snapshotsLeft` and `usageWarning`.

