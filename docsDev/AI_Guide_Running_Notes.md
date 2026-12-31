# AI Guide: Running Notes (for the combined AI help file)

Developer notes, not a help guide (not in `public/docsHelp/`, not in the registry). Kept up to date while
AI features change, so the combined user guide can be written from them. Started 19 Dec 2026.

## The combined guide (built 20 Dec 2026)

Done: `public/docsHelp/Common_14_AI_Guide.md` (slug `common-14-ai-guide`). Common_06 and
Common_14_AI_Do_Guide were deleted; old slugs redirect (helpapp and tbwww `next.config.mjs`).
Keep this file for changes after that, and add them to the guide too. The original plan:

- Rename `public/docsHelp/Common_14_AI_Do_Guide.md` to one AI guide (working name
  `Common_14_AI_Guide.md`, "AI in Timebars: AI Do, AI Create and AI Help") with three parts:
  1. **AI Do**: today's Common_14 sections 1-10.
  2. **AI Create**: today's Common_06 sections "Getting Started" to "Tips" (levels L1-L4, staffing, files).
  3. **AI Help**: Common_06 "The Ask AI Help Assistant" and troubleshooting.
  Plus one shared part: where to open each (bar menu, top nav), login, limits, Undo, troubleshooting.
- Common_06 then goes (or becomes a short pointer). Steps: registry `lib/help/helpDocs.js` (Common_06 and
  Common_14 rows), `HelpChatPanel.jsx` list if listed there, tbrunp `scripts/ai/helpDocsLoader.js`,
  links from other guides (`npm run check:help` finds them), `npm run toc`, Complete Reference Guide
  recipes (`tools/buildCompleteGuides.py`) and PDFs.

## Where each feature opens

- Bar right-click menu (tbrunp `scripts/aido/barMenu.js`): AI Do, AI Help Assistant, AI Create Assistant,
  Create Resource Plan (L2), Create Allocations… (L3, opens the AI Create popup set to Allocations).
- AI Help is also on the top nav.

## AI Create (tbrunp `scripts/ai/askAiCreate.js`, helpapp `/api/ai/create-*`, `staff-tasks`)

- **L1 Portfolio**: "Create the Project Bar" or "Create the whole Project" (WPs, Tasks, Milestones, no
  Allocations: add them later with Create Allocations). "Project from a document" (`/api/ai/generate`).
- **L2 Project, Build the WBS**: the AI reads the Project's fields, grouped:
  core (Description, Objectives & Scope, Implementation Approach, Capabilities Needed), supporting
  (constraints, dependencies, criteria, compliance, vendors, stakeholders; Agile fields in Agilebars only),
  sizing (Budget Hours, Budget Cost and the like). Not sent: Options Analysis, Executive Summary,
  Background, Problem / Opportunity, Key Project Metrics. Add file / Insert sample are hidden here.
  Tick-box "Write the AI-drafted scope" (always ticked at start): the AI also writes a scope summary into
  Objectives & Scope; the old text is kept under "Previous Text <date>", the new one under
  "AI-drafted scope, <date>, please review". Undo on the toast.
- **L2 Project, Build the WBS from a file**: the file is the only source of bars (the Project's fields are
  not used to make bars). Files: .docx, .xlsx, .csv, .md, .txt (an old .doc: save as .docx). Notes can be
  typed with the file. Up to 150 rows shown in a preview before saving; a bigger file is sent Work Package
  by Work Package. The preview says how many file items were placed / not placed. Estimate hours go
  exactly into Budget Hours; Budget Cost only from the file (WP or Task), never on an Allocation, never
  hours x rate. A WP budget is split over its Tasks. Option "Assign Generic roles": adds Generic
  Allocations (sizing below).
- **L3 Work Package**: Create the Tasks (also reads the Project's core fields). "Create Allocations - for
  Tasks that have none": choice Generic roles (default) or named People, plus notes. Skips Tasks that are
  allocated or 100% complete.
- **Generic role sizing (code, not AI)**: 8-hour day, 50% time on, Tasks at most 4 weeks (20 work days).
  More than 80 hours: another Allocation. Window too short: raise % up to 100, then add Allocations. The AI
  only picks 1-3 Generic roles per Task (and hours when a Task has no budget).
- **Predecessors in AI Create** (L2 Build the WBS, Build from a file, L1 whole Project): finish-to-start
  links only from a "depends on" column in the file or from the user's own words ("create the delivery
  task and the on site milestone and link them"), never from row order. Task / Milestone follow Task /
  Milestone. A linked Milestone moves to its Task's finish. The preview shows "after <name>". A delay of
  the Task then pushes the Milestone later (engine).
- L4 Task: assign people.

## AI Do (tbrunp `scripts/aido/`, helpapp `/api/ai/do`)

- New 19 Dec: setDuration ("make every task that begins with Delivery 7 days", "add 3 days to"),
  where.nameStartsWith; predecessors on Milestones and Risk / Issue / CR rows (Task or Milestone before
  them); pairs by name ("each On Site task follows its Delivery task").
- Pins (constraints), 19 Dec: "pin T-104", "pin the go-live milestone on 15 Mar" (moves it there through the
  engine, then pins), "unpin everything under WP-2", "which tasks are pinned". Tasks, Milestones, Gates only;
  TB / CB. A pinned bar stays put when its predecessor moves; What changed and Critical Path Analysis say
  "Pinned date before its predecessor finishes". A pinned bar you name in a move moves, keeps its pin on the
  new date (tbConstraintDate), and AI Do says so (Jim).
- ROM estimate, 20 Dec: "set the ROM to 250k" sets tbMDROMEstimate (ROM Estimate / Budget Estimate, a
  picklist of cost bands) and says which band; never Budget Cost or a baseline. Prompt rules only.
- Covered in Common_14 today (scheduling engine rules, allocation hours, paste rows, What changed,
  critical path, Undo, voice and mic check, limits 2000 characters, risks/sprints/portfolio).

## AI Help (tbrunp `scripts/ai/askHelp.js`, helpapp `/api/ai/help`)

- Answers only from the help guides in `public/docsHelp/`; Common_06 sections "The Ask AI Help Assistant".

## Admin facts (in Administrators_Guide 19.4 / 19.5)

- All routes on `gemini-2.5-flash`, set in code (`lib/ai/provider.js` ROUTE_MODELS). No settings for the
  sizing rules. 300 s timeout for long builds; a big file makes several calls (30 per minute per address).

## Change log

- 19 Dec 2026: WBS field groups, AI-drafted scope, Build the WBS from a file, Generic role Allocations,
  Create Allocations popup, Word (.docx) files. Admin Guide route table brought up to date.
  Later the same day: whole Project keeps its Project bar; Charter fill error fixed; AI Do setDuration and
  wider predecessors; AI Create links.
- 20 Dec 2026: AI Do knows ROM (Rough Order of Magnitude). Lag / lead, Network Diagram and a formal Gantt chart
  are todos (tbrunp `docsOtherNew/AI_Todos.md`).
- 20 Dec 2026: combined AI Guide written (Part 1 AI Do, Part 2 AI Create, Part 3 AI Help, troubleshooting,
  Coming later: lag / lead, Gantt and network diagrams, resource levelling). Glossary (Common_02a) added to the
  Complete Reference Guides; guide links may now hold a hyphen in the file name.
- 24 Dec 2026: markdown from AI or a document is saved as formatted text with tables; AI Create log is below the box.
- 31 Dec 2026: AI Do makes Gantt charts to order (`ganttChart`, opens the Gantt Report; Formal Print and Baseline are for
  everyone) and sets lag / lead (`setLag`: moves the successor, nothing stored). Guide sections 2 and 5 updated.
