# AI routes contract (`/api/ai/*`)

The Timebars apps (AB / TB / CB, repo tbrunp) call these routes through their own nginx at `/ai/<route>`
(`scripts/ai/aiAuth.js`, `aiFetch`). Request and response JSON are shared with the app: change both sides
together and update this file.

Every route: `POST`, JSON body, `Authorization: Bearer <Strapi JWT>`, checked by `lib/ai/guard.js`
(size cap, per-IP rate limit, Strapi login). Errors come back as `{ error }` (guard) or
`{ success: false, error }` with a 4xx/5xx status. `GET` answers 405.

| Route | App caller | Purpose |
|---|---|---|
| `do` | `scripts/aido/aiDoBar.js` | AI Do: plan actions from the user's words (below) |
| `help` | `scripts/ai/askHelp.js` | AI Help Assistant: answer from the help files |
| `create-project` | `scripts/ai/aiCreateProject.js`, `aiCreateUpdateFields.js` | Projects under a Portfolio; Project charter fields |
| `create-wbs` | `scripts/ai/aiCreateWbs.js` | Work Packages, Tasks, Milestones, Risks |
| `staff-tasks` | `scripts/ai/aiCreateStaffing.js` | People on Tasks |
| `resource-plan` | `scripts/ai/aiCreateResourcePlan.js` | Generic-role resource plan |
| `bcase` | `scripts/ai/timebars-gemini-bcase.js` | Business case fill |
| `publish-alert` | `scripts/tbAutoAlert.js` | Alerts after a publish (no AI call) |

Shared Gemini client: `lib/ai/gemini.js` (model, key in header, errors). `do` uses it; the other routes move
onto it next without changing their JSON.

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
- `bars`: compact list for name to ID matching, at most 3000 used. `text`: at most 2000 characters used.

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
