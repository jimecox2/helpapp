![Timebars Logo](/images/help/logos/timebars-ltd-logo-final.png)
---

# AI Guide: AI Do, AI Create and AI Help

Timebars, Costbars and Agilebars have three AI tools. Each one has its own job:

| Tool | What it does | Where you open it |
|---|---|---|
| **AI Do** | Changes the plan you already have: progress, dates, hours, people, risks, sprints, baselines, portfolio reviews. Typed or spoken. | Right-click a bar, then **AI Do…** |
| **AI Create** | Builds new rows under a bar: Projects, Work Packages, Tasks, Milestones, Risks and Allocations, from your text or a file. | Right-click a bar, then **AI Create Assistant** |
| **AI Help** | Answers "how do I…" questions from these help guides. It changes nothing. | **AI Help** on the top menu or the canvas toolbar |

New to the scheduling words used here (float, critical path, baseline, constraint)? See the
[Project Scheduling Terminology Glossary](Common_02a_project-scheduling-terminology.md).

## Table of Contents

- [Before you start](#before-you-start)
- [Part 1: AI Do](#part-1-ai-do)
  1. [Opening AI Do](#1-opening-ai-do)
  2. [What you can ask](#2-what-you-can-ask)
  3. [How AI Do follows the scheduling engine](#3-how-ai-do-follows-the-scheduling-engine)
  4. [More hours on an allocation](#4-more-hours-on-an-allocation)
  5. [Durations, predecessors and pins](#5-durations-predecessors-and-pins)
  6. [Pasting rows from a spreadsheet](#6-pasting-rows-from-a-spreadsheet)
  7. [What changed, and the critical path](#7-what-changed-and-the-critical-path)
  8. [Baselines and the ROM estimate](#8-baselines-and-the-rom-estimate)
  9. [Risks, sprints and portfolio reviews](#9-risks-sprints-and-portfolio-reviews)
  10. [Undo, voice and limits](#10-undo-voice-and-limits)
  11. [Prompts to try](#11-prompts-to-try)
- [Part 2: AI Create](#part-2-ai-create)
  12. [Opening AI Create and the Get Started bar](#12-opening-ai-create-and-the-get-started-bar)
  13. [From a Portfolio (L1): a Project](#13-from-a-portfolio-l1-a-project)
  14. [From a Project (L2): the WBS and more](#14-from-a-project-l2-the-wbs-and-more)
  15. [From a Work Package (L3): Tasks and Allocations](#15-from-a-work-package-l3-tasks-and-allocations)
  16. [From a Task (L4): people](#16-from-a-task-l4-people)
  17. [Generic roles, Resource Plans and named people](#17-generic-roles-resource-plans-and-named-people)
  18. [Tips for AI Create](#18-tips-for-ai-create)
- [Part 3: AI Help](#part-3-ai-help)
  19. [The AI Help Assistant](#19-the-ai-help-assistant)
- [Troubleshooting](#troubleshooting)
- [Coming later](#coming-later)

---

## Before you start

- **Sign in to the Timebars Cloud.** Every AI tool asks the Timebars AI service, which checks your
  login. If you see *"Please log in to the Timebars Cloud to use AI"*, log in from the Publishing page
  (or the Login button) and try again.
- **What is sent.** Your words and the fields of the bars the AI needs (names, dates, hours, the
  Project's text fields) go to the AI service, which uses Google Gemini. Rows you paste into AI Do are
  read in your browser and are not sent.
- **Nothing changes by surprise.** AI Do shows what it will do and waits for **Run**. AI Create shows a
  preview for the big builds. Both put an **Undo** button on the toast.
- **The bar you right-click matters.** *"This task"*, *"this project"* and *"under this"* mean the bar
  you right-clicked, and new rows are placed under it.

---

## Part 1: AI Do

AI Do is a command bar that changes your plan for you. You type or say what happened, for example
*"Design is 60% done and will finish on 22 Jan"*. AI Do tells you in one short paragraph what it will
do, you press **Run**, and the change is made.

AI Do follows the same scheduling engine and rollup rules as the app itself. A bar AI Do changed looks
exactly like a bar you dragged or typed into: the same dates, actuals, hours, cost and % complete.

## 1. Opening AI Do

Right-click a bar on the canvas, the Gantt view or the Kanban board (or a table row that has the CS
form icon) and choose **AI Do…**. The bar you right-clicked, and the project it belongs to, are what AI
Do looks at first.

## 2. What you can ask

| Kind of work | Examples |
|---|---|
| Progress | *"T-104 is 50% done and finishes 20 Jan"*, *"Design started on Monday"*, *"the vendor review is done"* |
| Blocked work | *"Integration is blocked by the vendor"* sets Timebar Status and Schedule Status to Blocked, with the reason and date |
| Moving work | *"push every task in Build out two weeks"*, *"start Testing on 3 March"*, *"move the report date one week"* |
| Durations and links | *"make every task that begins with Delivery 7 days"*, *"design before build before test"*, *"add 2 days lag after T-104"*, *"pin the go-live milestone on 15 Mar"* (section 5) |
| Hours and cost | *"increase T-104 to 120 hours"*, *"make Anna's allocation on Design 200 hours"* |
| Fields | *"set the priority of this project to High"*, *"fix the spelling in the description"*, *"set the ROM to 250k"* |
| New rows | *"add three tasks under A029: design, build, test, one week each"*, *"add a milestone Go-live on 30 April"* |
| Schedule checks | *"what is the critical path?"*, *"fix the schedule problems"*, *"which milestones are due in the next 4 weeks?"* |
| People | *"replace Bob with Carol from 1 Feb"*, *"who is free in March?"*, *"Anna is on leave 10 to 14 Feb"*, *"do we have enough people for the next 6 months?"* (spare or short hours by role and month, with a button to the Resource Usage grids) |
| Baselines | *"baseline this project"*, *"show the baselines"*, *"make BL02 the active baseline"* (section 8) |
| Risks, issues, CRs | *"log a risk: the supplier may be late"*, *"close risk 16056"*, *"approve CR 16070"*, *"which CRs are waiting for approval?"* |
| Sprints | *"move the first 10 backlog items to Will Do"*, *"close this sprint"*, *"size these items"* |
| Portfolio | *"portfolio review for my meeting, focusing on budget"*, *"which projects are red?"*, *"score the new requests"* |
| Reports | *"open the weekly status report"*, *"show me what is overdue"* |
| Gantt charts | *"make a Gantt chart for A012 from March to September, without allocations"*, *"Gantt of everything still open in this project, with the baseline"*, *"print a formal Gantt chart for the steering committee"* |

A Gantt chart opens in the **Gantt Split View**. A line above it says what the chart shows, and **Clear** brings
the full report back. See the Gantt Split View in the
[Forms, Reports and Graphs Guide](Common_05_Forms_Reports_And_Graphs_Guide.md).

Questions (who is free, risk review, sprint read-out) answer straight away in the bar. Anything that
changes data waits for **Run**. When a Run would change more than 20 rows, the Run button says how
many. Deletes, bulk changes and publishing always ask first.

## 3. How AI Do follows the scheduling engine

Every bar follows one of five rules, decided by what sits beneath it. AI Do uses the same rule for each
bar that the app uses. The full engine rules are in the
[Data Model and Scheduling Engine Guide](Common_03_Data_Model_and_Scheduling_Engine_Guide.md#6-scheduling-engine--scenarios).

| Bar | Where its hours and cost come from | What AI Do may set |
|---|---|---|
| **Allocation** (L5) | The engine: workday × % allocated × work days, priced at the pay rate | Dates, % allocated, workday, hours to go, person |
| **Task with allocations** | The rollup of its allocations | Dates only. A % complete moves the finish, and AI Do tells you the % that gives |
| **Row with no children** (Task, Sub-Project, Project or Portfolio) | Typed by hand | Dates **and** work, cost, actuals, remaining and % |
| **Row with child tasks** | The rollup of its children | Dates only |
| **Milestone or Gate** | None | Its date, and done |

What this means in practice:

- **Dates are set against the report date.** The report date means the evening of that day. A bar
  that finishes on or before it is complete (100 %, actual finish set). A bar that starts on or before it and
  finishes later is in progress (actual start set). A bar that starts after it has not started.
- **A move keeps the duration.** Bars move by work days, around weekends and holidays, exactly like a drag.
- **On a row with no children, more hours never raises cost.** There is no pay rate below an allocation,
  so AI Do changes the hours and tells you the cost did not change, with its current value.
- **A row with no children that is in progress keeps its actuals when its finish moves.** The hours and
  cost still to go are worked out from the row's own rate of work, so a longer task needs more hours. A
  drag on the canvas does the same.
- **Hours on a task with allocations go on the allocations.** If you ask for them on the task, AI Do
  says where to put them instead.
- **Work past the Project's finish.** The Project Finish milestone moves later and the Project bar stretches,
  unless the milestone is pinned: then both stay and AI Do tells you the work runs past it, as on the canvas.
- **Sub-Project and Portfolio bars are not stretched.** If a task ends up past one, AI Do lists it under What
  changed. An allocation that runs past its task stretches the task.

## 4. More hours on an allocation

*"Make Anna's allocation 200 hours"*: AI Do keeps the dates and the workday and works out the
% allocated that gives 200 hours.

- If that is 100 % or less, AI Do sets it and the engine does the rest.
- If it would need more than 100 %, nothing is changed. AI Do shows the choices as buttons, with the
  numbers worked out:
  - **Finish later**: 100 % allocated and a later finish date.
  - **Longer workday**: 100 % allocated and a longer workday (up to 24 hours).
  - **Hours to go**: lock the hours still to go. This keeps the dates and the hours already worked.
- If the allocation is in progress, a new % allocated also changes the hours already worked, because the
  rate applies to the whole bar. AI Do shows **Hours to go** as a choice next to it.

The same three inputs are on the allocation form (the small icon on an allocation bar): workday,
% allocated and hours to go.

## 5. Durations, predecessors and pins

**Durations.** *"Make every task that begins with Delivery 7 days"* or *"add 3 days to T-104"* sets the
duration in work days and moves the finish through the engine. You can pick bars by name (*"begins
with"*), by ID or by a group (*"every task under WP-2"*).

**Predecessors** (finish-to-start links). *"Design before build before test in A029"*, *"all of A029
before Go-live"*, *"each On Site task follows its Delivery task"* (pairs matched by name), or
*"suggest predecessors for this work package"*. A Task, Milestone, Risk, Issue or Change Request can
have several predecessors, each a Task or a Milestone, and the one that finishes last sets the date.
Linking adds to the links already there; *"unlink go-live from T-104"* removes only that one. A linked
bar that starts too early is moved to its predecessor's finish. A link that would make a circle is
refused.

**Lag and lead.** A lag is a gap in work days between a predecessor and the bar that follows it. A lead is
an overlap: the bar starts before its predecessor finishes.

- *"Add 2 days lag after T-104"*, *"let testing start 3 days before build finishes"*, or right-click a
  Task and say *"set a 10 day lag"*. *"Another 2 days"* adds to the gap there is now.
- Before you press **Run**, AI Do shows the gap now, the new gap and the new start date. The bar moves
  through the engine, with its allocations and the bars that follow it.
- With several predecessors, AI Do asks which one to measure from. With none, it asks you to make a
  predecessor first. A bar that has already started does not move.
- The lag is not stored in a field. The gap or overlap stays the same when the predecessor moves later on.
- The Critical Path Analysis report lists a lead as a date problem, because it does not know that the
  overlap is planned.

**Pins** (constraints, Timebars and Costbars). *"Pin T-104"*, *"pin the go-live milestone on 15 Mar"*
(moves it there through the engine, then pins it), *"unpin everything under WP-2"*, *"which tasks are
pinned?"*. Tasks, Milestones and Gates can be pinned.

- A pinned bar stays on its date when its predecessor moves. If the predecessor now finishes later,
  What changed and the Critical Path Analysis report show *"Pinned date before its predecessor
  finishes"*.
- A pinned bar you name in a move does move. It keeps its pin on the new date, and AI Do says so.

## 6. Pasting rows from a spreadsheet

Copy rows and columns from Excel, Google Sheets, LibreOffice or a report table, including the header
row, and paste them into the AI Do box. A chip shows how many rows were read. Press **Send**.

Pasted rows are read in your browser. They are not sent to the AI, so there is no character limit (up to
300 rows) and no AI cost. Column names can be in any order and any case; the plain names below or the
field names (`tbFinish`, `tbWork`, …) both work.

**Schedule rows (Tasks, Sub-Projects, Projects):**

| Column | Notes |
|---|---|
| `ID` (or `Name`) | Which bar. Unknown IDs are listed and skipped |
| `Start`, `Finish` | Moved through the engine |
| `Actual Start`, `Actual Finish` | |
| `% Complete` | |
| `Work`, `Actual Work`, `Work Left` | Rows with no children only |
| `Cost`, `Actual Cost`, `Cost Left` | Rows with no children only |

A bar whose numbers come from allocations or children gets its dates only; AI Do says which columns it
left out and why.

**Allocation rows:** use the columns below. A row with `Task` and `Person` and no allocation yet creates
one.

| Column | Notes |
|---|---|
| `ID`, or `Task` + `Person` | Which allocation |
| `% Allocated`, `Hours/Day` | The engine works out hours and cost |
| `Start`, `Finish` | |
| `Hours Left` | Locks the hours to go |
| `Hours` | Follows the rules in section 4; a row that needs over 100 % is listed, not changed |

Example (tab-separated, as Excel copies it):

```
ID	Finish	% Complete	Work
T-104	20-Jan-2027	50	120
T-105	03-Feb-2027
```

## 7. What changed, and the critical path

After a Run that changes the schedule, AI Do lists what changed:

- milestones that moved, finishes that are later or earlier, work now complete, work now overdue;
- **links broken**: a task that now starts before its predecessor finishes;
- **pinned dates** now before their predecessor's finish;
- tasks newly on **negative float**;
- a **longest path** that got longer, and the date it now ends;
- **work past the project finish**: work that now ends after the Project Finish milestone (a milestone
  named, for example, *Project Finish* or *Contract Finish*), or after the Project bar when there is none.

The float of every activity in the projects the Run touched is saved, so the Critical Path Analysis
report (Report Menu → Project) and the grids show the new numbers.

## 8. Baselines and the ROM estimate

**Baselines.** *"Baseline this project"* takes a new baseline (BL01) of the bar and every bar below it.
The baseline it replaces is kept as an earlier one (BL02, BL03, BL04). *"Baseline the tasks that have
none"* adds a baseline only where one is missing. *"Show the baselines"* lists them with when they were
taken, by whom, the note, finish and cost. *"Make BL02 the active baseline"* swaps it with BL01, so
nothing is lost. *"Clear the baseline"* asks first. The same work is on the bar menu under **Baseline…**.

**ROM estimate.** *"Set the ROM for this project to 250k"* sets the **ROM Estimate** picklist (Rough
Order of Magnitude, in cost bands) and tells you which band it picked, for example *101K to 300K*. It
never changes Budget Cost or a baseline. *"Which projects have no ROM estimate?"* opens the report that
shows it.

## 9. Risks, sprints and portfolio reviews

### Risks, issues and change requests

A new risk, issue or change request is a 2-week bar placed near its project, with whatever you said about
it (owner, probability, impact, mitigation, cost and date impact of a CR). Meeting notes work too: *"the
vendor might miss the deadline, quite likely, Tariq owns it. The test lab is down. Sales asked to add
single sign-on"* makes a Risk, an Issue and a CR.

You can then close items, approve or reject a CR (Approved sets the CR state; Rejected sets its Timebar
Status), escalate an item one level or to a named level, run a weekly risk review, and list the CRs
waiting for approval. The report-date sweep and the scheduling engine leave these bars alone: they carry
no progress. More in the [Risks, Issues and Change Requests Guide](Common_05_Risks_Issues_Change_Requests_User_Guide.md).

### Sprints

- **Stand-up (Agilebars):** *"22 started today. 24 is in testing but blocked, waiting on the API. 26
  done."* moves the cards to their lanes.
- **Read-out:** *"How is the sprint going?"*, *"will we make the sprint?"* (all three products; then the
  Burndown Chart from the same right-click menu).
- **Planning (Agilebars):** *"move the backlog to Will Do"* or *"move the first 10 backlog items to Will
  Do"*. The cards line up one after another from the sprint start, one line per person, and AI Do warns
  when the sprint holds more hours than the team has.
- **Closing a sprint:** AI Do makes the next sprint, named *"Placeholder for next sprint: (name)"*, the same
  length, starting the next work day, and writes a sprint summary into the closing sprint's **Executive
  Summary** (or the Status Summary or Description, if you say so).
  - Agilebars: every card not Done is **copied** to the new sprint with 0 hours (size it again later).
    Cards in progress keep their lane; the rest go to Backlog. The originals stay in the old sprint as its record.
  - Timebars and Costbars: tasks not started move to the new sprint. A task in progress is finished in the
    old sprint, and a *"(rest)"* task with the hours left goes to the new one.
- **Sizing (Agilebars):** *"what are the sizes of these items?"* sets the Size picklist only;
  *"size these items"* sets hours and the Size from them; *"make up hours from the sizes"* turns each Size
  into hours; *"we agreed 22 is 16 hours, 24 Large"* records a sizing meeting. AI Do learns the hours of
  each Size from your team's finished cards; with none it uses Small 4, Medium 12, Large 24, Huge 40, or
  the numbers you give. A card's bar is as long as its hours (at least 1 day). You see every card's new
  hours and Size before you press Run.
- **Sprint Name:** a Timebars or Costbars Project or Sub-Project run as a sprint under another name can
  carry it in **Sprint Name**. When it is filled in, the Burndown Chart and the AI Do sprint read-out and
  close show *"Sprint Name (bar name)"*.

### Portfolio reviews

- *"Score the new requests"* (Costbars) writes the Score, recommendation and decision notes.
- *"Portfolio health digest for the executives"*, *"which projects are red?"*, *"are any projects over
  budget?"* answer in the bar.
- *"Portfolio review for my meeting, focusing on…"* (Costbars) opens the **Portfolio Status and Balancing
  Report** for the portfolio and scrolls to the first section you asked about.
- *"Give me an analysis"* (Costbars) lists the report's sections to tick; **Write analysis** reads them,
  writes a short analysis into the portfolio's Executive Summary and the matching commentary fields
  (Financial, Resource, Decisions Required, Key Recommendations), replacing what was there, and shows it
  with a Copy button.

### Last Modified

Every change AI Do makes to a bar's fields sets that bar's **Last Modified** date, as an edit on a form
does. The scheduling engine, rollups and the report-date sweep do not.

## 10. Undo, voice and limits

- **Undo.** The toast after a Run has an **Undo** button. It puts back the bars, their metadata,
  baselines, the resource pool and the report date as they were before that Run. Only the last Run can
  be undone.
- **Voice.** Press the microphone and speak; the browser's own speech recognition turns it into text.
  Check the text before you send it. If nothing is heard, the **Mic check** link next to the microphone
  tests permission, lists your microphones, shows the live level and runs a speech test. Browser speech
  uses your default microphone and needs the internet.
- **Length.** A request can be up to 2,000 characters. A counter under the box shows how many are left.
  For a long list, paste rows (section 6) or send it in parts.
- **Names.** Name bars by their ID when you can (*"T-104"*). If a name matches more than one bar, AI Do
  asks which one you mean.
- **Report date first.** Set the report date (*"set the report date to Friday"*), then give progress, so
  actuals land on the right side of it.
- **Same rights as you.** AI Do can only change what the app lets you change. Fields hidden on a level's
  form are not offered.
- **Rewrites.** *"Fix the description"* corrects spelling and grammar only, unless you ask for more
  (*"make it shorter and more formal"*).
- **Monthly AI credits.** The AI add-on comes with credits per seat, shared by your organisation (150 per
  seat with a Standard edition, 300 with Enterprise). A question or a quick change uses 1 credit; a job
  that writes a lot (AI Create, Build the WBS, a whole project, a portfolio review) uses 3. The app warns
  at 80 %. When they are used up, AI stops until the 1st of next month, or until your Administrator buys more: **Buy more** on Usage in
  Timebars Cloud, or **Buy more credits** on My Orders.
  **Usage** in Timebars Cloud shows what is left and, for Administrators, who used what.

## 11. Prompts to try

The IDs are from the Timebars demo (Project A012, work package A029 with tasks 3773, 16054, 16055). Use
your own names or IDs.

- *"AWS proposal is done. Pilot is about 60 percent, 3 days left. Security assessment is blocked by the
  vendor, waiting on the pen-test quote."*
- *"Senior management is fully committed to the budget of 50,000 dollars and 300 hours."*
- *"Executive summary: vendor confirmed the hardware ships on the 12th, we stay on track."*
- *"Slip 16054 by 5 days."* / *"Move everything under A029 out 2 weeks."*
- *"Set health from the numbers for this project."*
- *"How much float does the AWS task have?"* / *"Clean up stale data."*
- *"Which RF engineer can take 40 hours between 1 and 26 February?"*
- *"Joe Invent leaves on 8 February, give his work to Tariq Mesh."* (splits the allocation that runs
  over the date)
- *"Swap the Developer placeholders for real people."*
- *"Close out this project."* (stops and lists any open work first)

---

## Part 2: AI Create

AI Create builds new rows under the bar you right-clicked. You describe what you want in plain words,
or give it a file, and it creates the Projects, Work Packages, Tasks, Milestones, Risks and Allocations.
You do not need to know any field names.

Your plan has five levels, and AI Create works one step down from the bar you start on:

**Portfolio (L1) → Project (L2) → Work Package / Sub-Project (L3) → Task (L4) → Allocation (L5, a person on a task)**

## 12. Opening AI Create and the Get Started bar

Right-click a bar and choose **AI Create Assistant**. The dialog shows the bar's ID and the limits of that
level at the top, and its **Options**. Click an option and the grey text in the big box says what to put
there. Where the title says *(optional)* you can leave the box empty: the AI works from the existing fields.
Press **Create** when you are ready. A running log below the box shows each step, then a summary of what was made and anything skipped.
Undo is on the toast. If the message says so, refresh the page (F5) to see the new bars.

**Add file and Insert sample** put the text of the document into the box, the same as pasting it in. Text you
already typed is kept and the document goes after it, so you can add several. The two buttons show only for the
options that use a document. *Build the WBS*, *Create Allocations* and a Task take typed instructions only.

**Formatted text and tables.** When a document or the AI's answer has headings, lists, bold text or tables, they
are saved as formatted text in rich text fields such as Description or Objectives and Scope, and a table stays a
table. The same happens with AI Do, the Charter fill and text you paste into a rich text box. Plain fields, such
as names and picklists, keep plain text. For text saved earlier that still shows marks such as `##` or `|---|`,
run **Migrate Rich Text** once (Start → Data Actions).

**The Get Started bar.** On an empty Timebars or Costbars canvas the app places one Portfolio (L1) bar,
*"Right-click here to get started with AI Create"*, running from today for about six months. Right-click it,
choose **AI Create Assistant**, and describe your first project. Agilebars has no Portfolio level and no
Get Started bar: start from a Project (sprint backlog) bar.

## 13. From a Portfolio (L1): a Project

Two options:

- **Create the Project Bar** (one bar only). Paste a Business Case (formal or rough) or type a name and
  short description. The AI creates one **Project (L2)** as a **New** initiative and maps your text into
  the Project Charter fields. Anything it cannot place is kept under headings in **Management Notes**, so
  nothing is lost. Tick **Fill in missing Project Charter fields with AI** to have it also fill the
  Charter fields that are still empty (value proposition, success criteria, benefits). Build the Work
  Packages afterwards from the Project (section 14).
- **Create the whole Project** (Work Packages, Tasks, Milestones, Risks and the Charter fields in one go).
  Paste or add your documents (charter, business case, task list as CSV or Excel, cost estimate, risk
  register) or press **Insert sample**. A task list is followed line by line. You see the rows before
  anything is saved (up to 150 rows). It makes **no Allocations**: afterwards, right-click each Work
  Package and use **Create Allocations** (section 15).

## 14. From a Project (L2): the WBS and more

Five options. Pick one.

### Build the WBS (the scope is short or not written yet)

1. Keep **Build the WBS** selected. Leave the box empty to let the AI work from the Project's fields, or type
   how the work should be broken down, for example *"a design phase, a build phase and a testing phase"*.
2. Tick-boxes:
   - **Write the AI-drafted scope into Objectives and Scope** (ticked at the start). After the build,
     Objectives and Scope gets a scope summary under the heading **"AI-drafted scope, (date), please
     review"**. Text already in the field is kept above it under **"Previous Text (date)"**.
   - **Assign people to the Tasks (Human resources)**: the best-fit named person for each Task (section 17).
3. Press **Create**. Undo removes the new rows and puts Objectives and Scope back.

Result: **Work Packages (L3)** under the Project, each with its **Tasks (L4)** and **Milestones**. There is
no Add file here: the AI works from the Project's fields and your text.

**What the AI reads from the Project** (fill these in first for a better breakdown):

- **Main fields:** Description, Objectives and Scope, Implementation Approach, Capabilities Needed.
- **More about the work:** Constraints / Assumptions, Key Dependencies, Success Criteria, Prerequisites
  Checklist, Next Steps, Compliance Requirement, Regulatory Approvals, External Integrations, Vendor
  Dependencies, Scope Commentary, WBS Description, Stakeholder Description. In Agilebars also Acceptance
  Criteria and Definition of Ready.
- **Size:** Budget Hours and Budget Cost (the Tasks' hours aim to add up to about the Budget Hours), Size,
  Estimation Class, ROM Estimate, Team Size, Project Type, Initiative Type.

Fields that say *why* the project exists (Executive Summary, Background, Problem / Opportunity, Options
Analysis, benefits and financials) are not used for the breakdown. Your own text in the box always wins.

### Build the WBS from a file (the scope is set by your estimators or a contract)

1. Select **Build the WBS from a file**.
2. Press **Add file** (or drop the file on the box): your scope of supply or estimate as **.docx**,
   **.xlsx**, **.csv**, **.md** or **.txt** (save an old Word .doc as .docx first). Type any notes above
   the file's text, for example *"group by discipline"*. Pasted text alone is read as notes: this option
   needs a file.
3. Optional: **Assign Generic roles**, so each new Task also gets Generic role Allocations sized from its
   Budget Hours (section 17).
4. Press **Build from file**. Check the preview and the coverage line (for example *"42 scope items found,
   40 placed, 2 not placed: …"*), then press **Insert**, or **Cancel** to change the file.

How the file is used:

- **The bars come from the file only.** Every scope item becomes a Work Package or Task; nothing is
  invented. The Project's fields are used only to name and order the phases.
- **Hours and cost go into Budget Hours and Budget Cost exactly**, on the row that carries them. A Work
  Package's hours are shared over its Tasks. Budget Cost comes only from the file, never from hours × rate.
- A WBS or item number in the file is copied into the WBS No field as written.
- Tasks last at most 4 weeks; longer work is split into parts.
- Up to 150 rows at a time. A bigger file is built one Work Package group at a time, with one preview at
  the end.

### The other three Project options

- **Extract known Risks**: paste the text of your risk list, or add a file with it. Each risk is created under the Project exactly as
  written; nothing is invented, merged or dropped.
- **Update this Project's fields**: writes your charter text into the Project's existing fields. It adds no
  new bars. **Only fill fields that are empty** is ticked at the start, so fields that already have text are
  kept, except a field you name (*"Executive Sponsor: Jane Doe"*). Untick it to let your text replace
  existing text. Before anything is replaced you see the changes and press **Apply**.
- **Create a Resource Plan**: one *"Resource Plan"* Task with Generic role Allocations for the roles the
  Project needs (section 17). Leave the box empty and the AI uses the Project's existing fields, or type what
  the plan should be based on, for example *"use the Background and Scope"*.

### Links between the new rows

AI Create (Build the WBS, Build the WBS from a file, Create the whole Project) adds finish-to-start
predecessors only when your file has a "depends on" column or your words ask for them (*"create the
delivery task and the on site milestone and link them"*), never from row order. A linked Milestone moves
to its Task's finish, and the preview shows *"after (name)"*.

## 15. From a Work Package (L3): Tasks and Allocations

Three options:

- **Create the Tasks**: Tasks (L4) and Milestones for the Work Package, up to six Tasks a time. Leave the box
  empty to work from its fields, or type, paste or add a file with the Tasks you want. Tick **Create Allocations for the Tasks (assign people)** to staff them with named people. The AI
  reads the Work Package's fields and the main fields of its Project, so a Work Package with little text
  of its own still gets Tasks that fit.
- **Create a Resource Plan**: as on a Project, under the Work Package.
- **Create Allocations, for Tasks that have none**: Allocations for the Work Package's existing Tasks
  that have none and are not 100 % complete, so it is safe to run again. Choose **Generic roles** (sized
  from each Task's Budget Hours, else its hours, else an AI estimate) or **People** (named people by role,
  skill and availability; a Generic role when nobody fits). Add notes, for example *"a Business Analyst on
  the requirements Tasks"*. A Task with an empty Budget Hours or Budget Cost keeps its current totals
  there first.

**Create Allocations…** is also on the Work Package's right-click menu: it opens this dialog on that
option. This is how you build a resource-loaded schedule one Work Package at a time.

## 16. From a Task (L4): people

Leave the box empty and the AI adds the one best person for the Task, or type who you want: names, roles, skills,
how many and % time on, for example *"a senior developer at 50% and two testers"*. Each Allocation gets the Task's
dates; change its dates or hours on the Allocation afterwards. The AI finds the matching people
in your Resource Pool and adds them as **Allocations (L5)** under the Task, one for each matching role
(*"a developer"* can give a Senior Developer and a Web Developer). New allocations appear below the task.

## 17. Generic roles, Resource Plans and named people

| | **Generic roles** (Resource Plan, Create Allocations: Generic roles, Assign Generic roles) | **Named people** (Assign people, Create Allocations: People, a Task) |
|---|---|---|
| **What it adds** | Role placeholders, for example *Project Manager*, *R&D* | Real people from your Resource Pool |
| **Answers** | *What kinds of people will this need, and how many hours?* | *Who will do this work?* |
| **Used when** | Early planning and estimating, before names are known | Detailed planning, staffing the actual work |

**How Generic roles are sized** (worked out by the app, not the AI):

- An 8-hour day (or the role's own calendar) at **50 %** time on, inside the Task's dates. Tasks last at
  most 4 weeks.
- One role at 50 % over 4 weeks carries 80 hours. Above that, another Allocation is added: 160 hours
  becomes two Allocations of 80 hours.
- When a Task is too short for its hours at 50 %, the % is raised first (up to 100 %), then another
  Allocation is added.
- The Allocations' hours add up to the budget. Their cost comes from each role's pay rate, so you can
  compare it with the Budget Cost before you take a baseline.
- The AI only picks the roles (one to three per Task), and the hours when a Task has no budget.

**How named people are picked:** by the Task's role and skill against each person's Primary Role and
Primary Skill, checking that they are not over-committed (average up to 100 %, peak up to 150 % a week).
If nobody fits, a Generic role is used, so a Task is never left empty without telling you.

**You control which Generic roles the AI can use.** It only sees Generic resources whose **Quantity is
greater than zero** in the Shared Resource Pool. Set roles that exist for reporting rather than work
(steering committees, governance boards) to **Quantity 0**: they stay in the pool and in reports, but
the AI never proposes them and they do not count as supply in the Supply and Demand grids. If a role you
expect never appears, it is almost certainly at Quantity 0.

## 18. Tips for AI Create

- Give real context: a Business Case, scope notes, timelines, budgets, key phases and who is involved.
- Work top-down: the Project first, then its Work Packages and Tasks, then the people.
- Big project? Build it in rounds, one phase or one section of your document per Create. The AI sees what
  already exists and adds to it without duplicating.
- Keep the Resource Pool healthy (people with roles, skills, rates and availability) so staffing has
  good choices.
- Avoid one-word asks like *"make a project"*: you get a generic result.

---

## Part 3: AI Help

## 19. The AI Help Assistant

**AI Help** on the top menu (or the canvas toolbar) opens a chat that answers questions about using the
app, for example *"How do I create a baseline?"* or *"How do resource charts work?"*. It answers only
from these help guides for your product (Agilebars, Timebars or Costbars), and says so when the answer is
not in them. It changes nothing in your plan. To make a change, use AI Do.

- Type your question and press **Ask** (or Enter). **Clear** starts a new conversation; **×** closes it.
- The welcome message shows how many help files were loaded. The assistant reads the common guides
  (including the Administrators Guide) and your product's User Guide. The Complete Reference Guides are
  left out on purpose: they repeat the same content.
- The same assistant is on the Timebars Cloud under **Help → Ask AI** (sign-in needed), next to the Help
  Library where you can read every guide.

---

## Troubleshooting

| Problem | What to do |
|---|---|
| *"Please log in to the Timebars Cloud to use AI"* | Log in from the Publishing page or the Login button, then try again. |
| AI Do or AI Create says the AI service is busy or did not answer | Wait a minute and try again. A big file makes several calls, so it can take a few minutes. |
| AI Create finished but nothing appears on the canvas | Refresh the page (F5). |
| No people were assigned to my Tasks | The Resource Pool has no suitable named (Human) people. Add people with roles and skills, then use **Create Allocations** on the Work Package. |
| The AI keeps proposing roles I don't want | Set those Generic roles to Quantity 0 in the Shared Resource Pool (section 17). |
| AI Do picked the wrong bar | Press **Undo**, then name the bar by its ID. |
| AI Do changed the hours but not the cost | That is the rule for a row with no children (section 3). Type the cost too if it should change. |
| The microphone hears nothing | Use **Mic check** next to the microphone (section 10). |
| The Help Assistant says some files could not be loaded | It names them and still answers from the rest. Refresh the page; if the warning stays, tell your administrator. |
| The rows don't match what I wanted | Undo, then give more detail (phases, deliverables, roles) and try again on the same bar. |

## Coming later

These asks are planned but not built yet:

- **Network diagrams** (*"a network diagram of WP-2 with the critical path"*). Today use the links on the
  Gantt Split View and the Critical Path Analysis report.
- **Resource levelling** (fixing over-allocation). Today AI Do opens the resource reports.

---

**Related guides:** [Project Scheduling Terminology Glossary](Common_02a_project-scheduling-terminology.md) ·
[Data Model and Scheduling Engine Guide](Common_03_Data_Model_and_Scheduling_Engine_Guide.md) ·
[Risks, Issues and Change Requests Guide](Common_05_Risks_Issues_Change_Requests_User_Guide.md) ·
[Earned Value with Timebars Ltd. Products](Earned_Value_With_TimebarsLtd_Products.md)
