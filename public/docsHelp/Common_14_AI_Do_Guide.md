# AI Do: Update Your Schedule in Plain Words

AI Do is a command bar that changes your plan for you. You type or say what happened, for example
*"Design is 60% done and will finish on 22 Jan"*. AI Do tells you in one short paragraph what it will
do, you press **Run**, and the change is made. The **Undo** button on the toast puts everything back.

AI Do follows the same scheduling engine and rollup rules as the app itself. A bar AI Do changed looks
exactly like a bar you dragged or typed into: the same dates, actuals, hours, cost and % complete.

## Table of Contents

1. [Opening AI Do](#1-opening-ai-do)
2. [What you can ask](#2-what-you-can-ask)
3. [How AI Do follows the scheduling engine](#3-how-ai-do-follows-the-scheduling-engine)
4. [More hours on an allocation](#4-more-hours-on-an-allocation)
5. [Pasting rows from a spreadsheet](#5-pasting-rows-from-a-spreadsheet)
6. [What changed, and the critical path](#6-what-changed-and-the-critical-path)
7. [Undo](#7-undo)
8. [Voice and the microphone check](#8-voice-and-the-microphone-check)
9. [Limits and tips](#9-limits-and-tips)
10. [Risks, sprints and portfolio reviews](#10-risks-sprints-and-portfolio-reviews)

---

## 1. Opening AI Do

Right-click a bar on the canvas, the Gantt view or the Kanban board (or a table row that has the CS
form icon) and choose **AI Do**. The bar you right-clicked, and the project it belongs to, are what AI Do
looks at first, so *"this task"* and *"this project"* mean that bar.

You need to be signed in: AI Do asks the Timebars AI service, which checks your login.

## 2. What you can ask

| Kind of work | Examples |
|---|---|
| Progress | *"T-104 is 50% done and finishes 20 Jan"*, *"Design started on Monday"*, *"the vendor review is done"* |
| Blocked work | *"Integration is blocked by the vendor"* sets Timebar Status and Schedule Status to Blocked, with the reason and date |
| Moving work | *"push every task in Build out two weeks"*, *"start Testing on 3 March"* |
| Hours and cost | *"increase T-104 to 120 hours"*, *"make Anna's allocation on Design 200 hours"* |
| Fields | *"set the priority of this project to High"*, *"fix the spelling in the description"* |
| Schedule checks | *"what is the critical path?"*, *"fix the schedule problems"*, *"which milestones are due in the next 4 weeks?"* |
| People | *"replace Bob with Carol from 1 Feb"*, *"who is free in March?"*, *"Anna is on leave 10 to 14 Feb"*, *"do we have enough people for the next 6 months?"* (spare or short hours by role and month, with a button to the Resource Usage grids) |
| Risks and reports | *"log a risk: the supplier may be late"*, *"open the weekly status report"* |
| Risks, issues, CRs | *"close risk 16056"*, *"approve CR 16070"*, *"escalate 16056 to the directors"*, *"which CRs are waiting for approval?"* |
| Sprints | *"move the first 10 backlog items to Will Do"*, *"close this sprint"*, *"size these items"* |
| Portfolio | *"portfolio review for my meeting, focusing on budget"*, *"give me an analysis of this portfolio"* |

AI Do never changes anything until you press **Run**. When a Run would change more than 20 rows, the
Run button says how many.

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

- **Dates are set against the report date.** A bar that finishes before the report date is complete
  (100 %, actual finish set). A bar that spans the report date is in progress (actual start set). A bar
  that starts on or after the report date has not started.
- **On a row with no children, more hours never raises cost.** There is no pay rate below an allocation,
  so AI Do changes the hours and tells you the cost did not change, with its current value.
- **A row with no children that is in progress keeps its actuals when its finish moves.** The hours and
  cost still to go are worked out from the row's own rate of work, so a longer task needs more hours. A
  drag on the canvas does the same.
- **Hours on a task with allocations go on the allocations.** If you ask for them on the task, AI Do
  says where to put them instead.
- **Parents are not stretched.** If a task ends up past its parent's finish, AI Do lists it under What
  changed. The one exception: an allocation that runs past its task stretches the task.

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

## 5. Pasting rows from a spreadsheet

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

## 6. What changed, and the critical path

After a Run that changes the schedule, AI Do lists what changed:

- milestones that moved, finishes that are later or earlier, work now complete, work now overdue;
- **links broken**: a task that now starts before its predecessor finishes;
- tasks newly on **negative float**;
- a **longest path** that got longer, and the date it now ends;
- **work past the project finish**: work that now ends after the Project Finish milestone (a milestone named, for example, *Project Finish* or *Contract Finish*), or after the Project bar when there is none.

The float of every activity in the projects the Run touched is saved, so the Critical Path Analysis
report (Report Menu → Project) and the grids show the new numbers.

## 7. Undo

The toast after a Run has an **Undo** button. It puts back the bars, their metadata, baselines, the
resource pool and the report date as they were before that Run. Only the last Run can be undone.

## 8. Voice and the microphone check

Press the microphone and speak; the browser's own speech recognition turns it into text. Check the text
before you send it. If nothing is heard, the **Mic check** link next to the microphone tests permission,
lists your microphones, shows the live level and runs a speech test. Browser speech uses your default
microphone and needs the internet.

## 9. Limits and tips

- A request can be up to 2,000 characters. A counter under the box shows how many are left.
- Name bars by their ID when you can (*"T-104"*). If a name matches more than one bar, AI Do asks which
  one you mean.
- Set the report date first (*"set the report date to Friday"*), then give progress, so actuals land on
  the right side of it.
- AI Do can only change what the app lets you change. Fields hidden on a level's form are not offered.

## 10. Risks, sprints and portfolio reviews

### Risks, issues and change requests

A new risk, issue or change request is a 2-week bar placed near its project, with whatever you said about
it (owner, probability, impact, mitigation, cost and date impact of a CR). You can then close items,
approve or reject a CR (Approved sets the CR state; Rejected sets its Timebar Status), escalate an item one
level or to a named level, and list the CRs waiting for approval. The report-date sweep and the scheduling
engine leave these bars alone: they carry no progress.

### Sprints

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

### Portfolio reviews (Costbars)

*"Portfolio review for my meeting, focusing on…"* opens the **Portfolio Status and Balancing Report** for
the portfolio and scrolls to the first section you asked about. *"Give me an analysis"* lists the report's
sections to tick; **Write analysis** reads them, writes a short analysis into the portfolio's Executive
Summary and the matching commentary fields (Financial, Resource, Decisions Required, Key Recommendations),
replacing what was there, and shows it with a Copy button.

### Sprint Name

A Timebars or Costbars Project or Sub-Project run as a sprint under another name can carry it in **Sprint Name**.
When it is filled in, the Burndown Chart and the AI Do sprint read-out and close show *"Sprint Name (bar name)"*.

### Last Modified

Every change AI Do makes to a bar's fields sets that bar's **Last Modified** date, as an edit on a form
does. The scheduling engine, rollups and the report-date sweep do not.

