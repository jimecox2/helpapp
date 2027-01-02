![Timebars Logo](/images/help/logos/timebars-ltd-logo-final.png)
---

# Data Model and Scheduling Engine Guide


## Table of Contents

1. [Introduction](#1-introduction)
2. [Data Hierarchy](#2-data-hierarchy)
3. [Parent–Child Relationships & WBS Ordering](#3-parentchild-relationships--wbs-ordering)
4. [Field Rules — What Every Row Must Carry](#4-field-rules--what-every-row-must-carry)
5. [Rollup Rules & Field Aggregation](#5-rollup-rules--field-aggregation)
6. [Scheduling Engine & Scenarios](#6-scheduling-engine--scenarios)
7. [Predecessor & Constraint Logic](#7-predecessor--constraint-logic)
8. [Where the Full Field List Lives](#8-where-the-full-field-list-lives)
9. [What Recalculate All Does](#9-what-recalculate-all-does)
10. [Values the Code Depends On](#10-values-the-code-depends-on)
11. [Status and Health Automation](#11-status-and-health-automation)
12. [Baselines](#12-baselines)
13. [AI Do and the Scheduling Engine](#13-ai-do-and-the-scheduling-engine)


---

## 1. Introduction

The platform is a multi-product scheduling application available in three variants — **Agilebars (AB)**, **Timebars (TB)**, and **Costbars (CB)**. All three products share the same underlying data model and a single client-side IndexedDB database. The differences between products are driven by different scheduling engines and configuration, not by separate codebases.

At the heart of the platform is a **five-level parent child data hierarchy**, where every item — from a top-level portfolio down to an individual resource allocation — is a record in the `tbTimebars` store with a `tbType` field that identifies its level:

| Level | `tbType` | Bar colour | Typical purpose | What its `tbSelfKey2` must point at |
|---|---|---|---|---|
| L1 | `Portfolio` or `Program` | dark brown | Top-level grouping of related projects | nothing — a root node has no parent |
| L2 | `Project` | green | A discrete deliverable or initiative | the parent L1, when a Portfolio exists |
| L3 | `Sub-Project` or `Work-Package` | orange | A work package or component within a project | the parent L2 |
| L4 | `Task`, `Milestone` or `Gate` | blue | Individual work items or schedule control points | its immediate parent — L3, or L2 when there is no Sub-Project |
| L5 | `Allocation` | gold | A resource's assignment to a task (TB/CB only) | the parent L4 Task — and it must also carry a `tbResID` that exists in `tbResources` |

A row may never skip a level or point at a parent that does not exist. An unresolved
`tbSelfKey2` orphans the row: it disappears from the hierarchy and contributes nothing to
any rollup.

**Important Note:** Agilebars is a Two Tier Hierarchy, Projects and Tasks, it has its own scheduling engine that skips the other levels. 

Parent–child relationships are established via the **`tbSelfKey2`** field: every child record stores the `tbID` of its parent. This single field is what the scheduling engine, rollup functions, and hierarchy rendering all rely on to traverse the tree — upward to aggregate totals and downward to render the timescale and Kanban views.

**Work and cost values are entered at the lowest level in use** — normally L5 Allocations, but any childless row (a Task with no allocations, or even a Sub-Project, Project, or Portfolio with nothing beneath it) acts as the leaf for its branch and may carry directly entered values — and they are **rolled up automatically** through the hierarchy. The `tbWork`, `tbAWork`, and `tbWorkRemaining` fields represent forecast hours, actual hours, and remaining hours respectively; `tbCost`, `tbACost`, and `tbCostRemaining` follow the same pattern for costs. A parent **with children** always holds derived totals: the rollup overwrites any manually set values on it, ensuring consistency from allocation to portfolio.

The three products use that model differently:

| Product | Hierarchy | Scheduling |
|---|---|---|
| **Agilebars** | two levels — **Project (L2) → Task or Story (L4)**. L1, L3 and L5 are not used | lane-based progress steps on the Kanban board, plus a sprint burndown |
| **Timebars** | the full five levels on a gantt-style timescale | dragging an L5 Allocation recalculates actual start, actual and remaining hours and cost, and percent complete, then rolls the totals up the chain |
| **Costbars** | the full five levels, same cost and hours model | as Timebars, extended with portfolio pipeline features — strategic value scoring and demand vs. capacity analysis |

This guide documents how data flows through that hierarchy — from the scheduling engine calculations at L5 up through each rollup stage to the portfolio total — and how the two stores (`tbTimebars` for core fields, `tbMetaData` for extended fields) relate to each other across all levels.


---

## 2. Data Hierarchy

The **tbTimebars** store in IndexedDB holds rows that represent different levels of work items. Each row is keyed by `tbID` (unique ID) and references its parent with `tbSelfKey2`. The `tbType` field determines its role in the hierarchy.

### Timebars and Costbars

The full hierarchy is:

**Portfolio → Project → Sub-Project → Task → Allocation**

Example:

- **Portfolio**: "Digital Workplace - Transformation"
- **Project**: "Synchronisation Client"
- **Sub-Project**: "Private Cloud Phase 1"
- **Task**: "Consume requirements"
- **Allocations**: "Alloc 1" and "Alloc 2"

Each row stores cost, work, dates, durations, and scheduling metadata. Higher-level rows (Sub-Projects, Projects, Portfolios) that **have children** always hold rolled-up totals — anything entered directly on them is overwritten by the rollup. A higher-level row **without children** is the leaf of its branch and may hold directly entered cost and work (see *Manual Cost, Work & Percent Complete* below).

At the task level, the rollup engine checks whether a Task has child Allocations. If Allocations exist, the Task's cost and work totals are summed from them. If no Allocations exist, the Task itself is treated as the leaf node and its own stored values are used directly in the rollup. This means allocations are optional — tasks without them still participate correctly in the hierarchy rollup.


### Agilebars

Agilebars uses a simplified two-level hierarchy:

**Project → Task (or Story)**

L1 (Portfolio/Program), L3 (Sub-Project), and L5 (Allocation) are not supported. Example:

- **Project**: "Sprint 4 - Mobile App"
- **Tasks / Stories**: "Design login screen", "Write unit tests", "Fix auth bug"

Tasks are always the leaf nodes in Agilebars. Cost and work values are entered directly on each Task, and the Project rolls them up. There is no allocation layer — resource assignment in Agilebars is handled through the Kanban board lanes and sprint membership rather than discrete allocation records.

---

## 3. Parent–Child Relationships & WBS Ordering

Every row in `tbTimebars` links to its parent through a single field: **`tbSelfKey2`**, which stores the `tbID` of the parent row. Root nodes (Portfolios with no parent) have `tbSelfKey2` set to null or empty. This one field is what every traversal — rollup aggregation, hierarchy rendering, connector drawing — depends on.

**Breadcrumb labels (`tbL1` through `tbL5`)** are derived display fields, not structural ones. They are cleared and regenerated each time `updateL1ToL5()` runs. Each row gets its ancestor names written into these fields by walking up the `tbSelfKey2` chain, so that any row can show its full path without a live tree traversal at render time:

| Field | Contains |
|-------|----------|
| `tbL1` | Portfolio or Program name |
| `tbL2` | Project name |
| `tbL3` | Sub-Project name |
| `tbL4` | Task name |
| `tbL5` | Allocation name |

**WBS ordering (`tbHierarchyOrder`)** is a dot-separated position string, zero-padded to two digits per level, always five segments deep regardless of the actual depth of the row. Examples:

- Portfolio: `01.00.00.00.00`
- Project: `01.01.00.00.00`
- Sub-Project: `01.01.02.00.00`
- Task: `01.01.02.03.00`
- Allocation: `01.01.02.03.01`

This field is used for display ordering and WBS-style report sorting. Like `tbL1–tbL5`, it is a computed field regenerated on demand by `updateTbHierarchyOrder()` — it is not a source of truth for structure, only for ordering. This pre-processed data make managing project data in the spreadsheets and the reports easier for the users.

---

## 4. Field Rules — What Every Row Must Carry

The rules in this section apply to **every** route data takes into the product: typed on a
form, generated by AI, or synced from the workbook. Data that breaks them does not throw
an error — it renders wrongly, or calculates wrongly, or quietly does nothing.

### Mandatory fields

**Every `tbTimebars` row, at every level:**

| Field | What it must hold |
|---|---|
| `tbID` | a unique alphanumeric identifier — the key everything else joins to |
| `tbName` | the display label shown on the bar, in grids and in reports |
| `tbStart`, `tbFinish` | planned dates, `DD-MMM-YYYY` (for example `15-Jan-2026`) |
| `tbType` | one of the reserved values — `Portfolio`, `Project`, `Sub-Project`, `Task`, `Milestone`, `Gate`, `Allocation` |
| `tbSelfKey2` | the parent's `tbID`, per the table in section 1. Empty only on a root Portfolio |
| `canvasNo` | always `1` |

**Every `tbMetaData` row:** `tbMDID`, which must **exactly** match its bar's `tbID`. That
single field is the entire join between the two stores — one metadata row per bar, no more
and no less.

**Allocations (L5) additionally require** the fields the scheduling engine calculates from:
`tbPayRate`, `tbPercentTimeOn`, `tbCalendar`, `tbWork`, `tbWorkRemaining`, `tbDuration`,
`tbRemainingDuration` and `tbPercentComplete`. Section 6 shows how they interact.

### Field typing

Three rules, and they are absolute.

**Numeric fields must be numbers, and default to `0` — never `null`, never `"na"`, never
blank:**

`tbWork`, `tbAWork`, `tbWorkRemaining`, `tbCost`, `tbACost`, `tbCostRemaining`,
`tbBudgetCost`, `tbDuration`, `tbRemainingDuration`, `tbPercentComplete`, `tbPayRate`,
`tbPercentTimeOn`, `tbCalendar`, `tbCoordTop`, `kbCoordTop`

A `null` or `"na"` in any of these propagates through every sum it touches: one bad value
at allocation level can empty a portfolio total. This is the single most common defect in
data arriving from a spreadsheet.

**Date fields must be `DD-MMM-YYYY` strings** — `07-Oct-2026`:

`tbStart`, `tbFinish`, `tbAStart`, `tbAFinish`

**Text fields hold `""` when empty**, never `null` or `undefined`. Every null and undefined
is blanked on the way in.

### Where a bar sits on the canvas

`tbCoordTop` is the vertical pixel position of a bar. On the Timebar View and the Legacy View you place bars
where you like, and that freedom is what lets far more work fit on one screen than a
conventional gantt chart — so the position has to be stored, not derived.

Data created **inside** the application gets this for free. Data you **generate or import**
must set it, or every bar stacks at the same height:

- Give the first bar in the hierarchy a starting value — **100 pixels** is the default if
  you have no reason to choose otherwise.
- Step each following bar down from it. The Bar Creator uses **50 pixels**; AI-generated
  rows use **35**, and place an Allocation **40** below its parent Task.

Any consistent step works. The numbers above are what the application itself uses.

### Metadata defaults

When a metadata row is created without them, three fields are filled in so the row is
never left in an unreportable state:

| Field | Default |
|---|---|
| `tbMDStatus` | `New` |
| `tbMDHealth` | `Not Assessed` |
| `tbMDPriority` | `Not Assessed` |

### Risks, Issues and Change Requests are Tasks

There is no `tbType` of `Risk`. A risk, an issue and a change request are all **Tasks**
carrying a `tbSubType`:

| To create a | Set `tbType` | Set `tbSubType` |
|---|---|---|
| Risk | `Task` | `Risk` |
| Issue | `Task` | `Issue` |
| Change Request | `Task` | `CR` |

`tbType` is forced to `Task` for all three. The `tbSubType` value is what routes the item
to the Risks and Issues views, draws its flag icon on the canvas, and keeps it out of
resource calculations — a risk is tracked work, not scheduled effort.

---

## 5. Rollup Rules & Field Aggregation

Costs and work flow upward through the hierarchy via the rollup engine (`tbschedulingengineRollups.js`). It builds an in-memory map of the entire hierarchy keyed by `tbID`, links children to parents via `tbSelfKey2`, then walks the tree bottom-up with `aggregateCostsAndWork()`.

The engine applies one rule at every node, regardless of type or level:

- **If a node has children**: its cost and work fields are overwritten with the sum of its children's values.
- **If a node has no children** (leaf node): its own stored values (`originalValues`) are written back as-is and passed upward unchanged.

The leaf-node rule is **not type-aware**. It does not distinguish between an Allocation, a Task, a Sub-Project, or a Project. A Milestone or Gate with no hours and no cost of its own does not count as a child, so hours and cost typed by hand on a bar stay when you put a milestone under it. Any node without children becomes the leaf at that branch and its own stored cost and work values participate in the rollup. This means it is valid to mix approaches within a single portfolio — some projects fully broken down to allocations, others with a cost and work figure entered directly at the project or sub-project level — and the rollup will aggregate all of them correctly into the portfolio total.

The general convention is that cost and work are entered at the Allocation level and that higher-level rows hold only derived totals. But this is a convention, not an enforcement. The engine simply sums whatever exists beneath each node and falls back to the node's own values when nothing is beneath it.

Running the rollup multiple times produces the same result — it is fully idempotent.

**Fields that roll up at every level:**

| Field | Meaning |
|-------|---------|
| `tbWork` | Forecast hours |
| `tbAWork` | Actual hours to date |
| `tbWorkRemaining` | Remaining hours |
| `tbCost` | Forecast cost |
| `tbACost` | Actual cost to date |
| `tbCostRemaining` | Remaining cost |

**The full bottom-up flow:**

```
Allocation (or any childless node)
  → summed into Task (or nearest parent with children)
    → summed into Sub-Project
      → summed into Project
        → summed into Portfolio
```

The Portfolio row is always the root node (`tbSelfKey2` = null). Its totals equal the sum of every leaf node beneath it, wherever in the tree those leaves sit.

**Percent complete is derived, not summed.** Percentages cannot be meaningfully added, so `tbPercentComplete` is excluded from the summed fields. Instead, immediately after a parent's children are summed, its percent complete is derived from the fresh totals using the same rule hierarchy as manual entry: 100 when the parent itself is complete (it has an actual finish date), otherwise from work when the parent has work (`tbAWork ÷ tbWork`), from cost when it has cost but no work (`tbACost ÷ tbCost`), and left unchanged when it has neither.

### Manual Cost, Work & Percent Complete (rows without Allocations)

When a user chooses not to create Allocations, cost and work are entered by hand on the lowest row in use — typically the L4 Task, but the same applies to a childless L3, L2, or L1. These rows are edited in the **Cost & Schedule popup form** (launched from the bar's status icon), where the Forecast row's three cost cells, three work cells, and % complete render as editable dotted-border inputs on Timebars and Costbars. Rows **with** children stay read-only there — their values come from the rollup, and any manual entry on them would be overwritten (children always win).

When you drop the first person on a task with forecast hours, the app asks whether to keep those hours or use the person's (see the Resource Allocator in the [Timebars User Guide](Timebars_User_Guide.md#resource-allocator)).

Every manual entry is auto-reconciled so the seven fields stay mathematically aligned:

| You enter | The system derives |
|-----------|--------------------|
| **Work** (first entry) | Work Remaining = Work, A Work = 0, % Complete = 0 |
| **A Work** later | Work Remaining = Work − A Work, % Complete = A Work ÷ Work × 100 |
| **% Complete** later (work present) | A Work = Work × %, Work Remaining = Work − A Work |
| **Work Remaining** directly | A Work is kept; Work is re-forecast to A Work + Work Remaining (same convention as the Allocation hours-to-go override) |
| **Cost fields**, no work present | identical rules on the cost triple; % Complete derived from cost |
| **Cost fields**, work present | Cost Remaining = Cost − A Cost kept consistent, but % Complete stays work-driven |
| **% Complete** with neither work nor cost | the typed percent is simply held for reporting |

The rule hierarchy for `tbPercentComplete` is therefore: **complete first, then work, then cost, user-entered as last resort**. If Allocations are later created beneath the row, the next rollup replaces the manual values with the children's totals — no cleanup needed.

**Completion always wins (all bar types).** A bar that carries an actual finish date (`tbAFinish`) is finished — that single field is what makes the Schedule Status read *Completed* and what the *Hide Completed Bars* filter looks for. The scheduling engine sets it on **any** bar type whose finish falls behind the report date, not just Allocations, so `tbPercentComplete` is forced to **100** on those rows too: Task, Sub-Project, Project and Portfolio as well as Milestone, Gate and Release. Previously only Allocations got the matching 100, which left completed rows sitting at whatever percent they happened to hold — complete by date, part-done by number — and Hide Completed Bars (which needs both the actual finish *and* 100%) never hid them.

Actual work and actual cost are **not** rewritten to match. The hours and money a row really consumed stay exactly as entered, so a completed row can legitimately read 100% with A Work below Work. Dates decide *whether* a row is done; the numbers stay a record of what it took. To show less than 100% on such a row, clear its actual finish date or move the bar out past the report date — percent then falls back to the work/cost rules on the next recalculation.

Because data can also arrive via AI generation and Spreadsheet Sync, these seven fields can drift out of alignment. The **Recalculate All** button runs a consistency checker before the rollup: on every childless L4–L1 row it treats forecast and actual work (and cost) as the source of truth, corrects the remaining and percent complete fields to match, and assumes actuals of 0 when only a forecast value exists. Allocation (L5) rows are never touched by the checker — they belong to the scheduling engine.

The scheduling engine (`tbschedulingengine2.js`) is triggered when a user drags or resizes an allocation bar on the timescale. It only recalculates **allocation-level fields** — tasks, sub-projects, projects, and portfolios are updated afterwards by the rollup engine, not by the scheduling engine directly.



---

> **Important — Manual Cost & Work at L1–L4:**
> The scheduling engine only recalculates cost and work fields for **Allocation (L5)** rows. If cost and work have been entered manually on a Task, Sub-Project, Project, or Portfolio row (i.e. the row has no children and is acting as a leaf node), those values are **not** recalculated from a pay rate when the bar is dragged or resized on the timescale. The engine updates the bar's dates and duration. A bar that is not started or complete keeps its work and cost exactly as they were. To have cost and work recalculate automatically on drag, the values must be held at the Allocation level.
>
> **In-progress rows keep hours, % and finish in step (13 Dec 2026).** When the duration of a row that spans the report date changes (drag, resize, or AI Do), its actual work, actual cost and actual start stay as they are: that is what was really spent. The work still to go is the row's own rate of work × the new remaining duration, where the rate is the remaining work ÷ the remaining duration before the change (so a re-forecast you typed is kept), or work ÷ duration when there was no remaining. Total = actual + remaining. Cost follows the same rule. % complete and the remaining fields are then put in step by the manual rules below.
>
> The one progress field the engine does write on these rows is `tbPercentComplete`, and only on completion: when the drag, resize, or report-date change puts the bar entirely behind the report date, the engine stamps the actual finish date and sets percent complete to 100. Work and cost are still left alone.
>
> Manually entered values are maintained through the **Cost & Schedule popup form** (click the bar's status icon): on a childless L4–L1 row the Forecast row's cost, work, and % complete cells render as editable (dotted-border) inputs, and every entry is auto-reconciled by the manual calculation rules described in the *Manual Cost, Work & Percent Complete* section below.

---

## 6. Scheduling Engine & Scenarios

The scheduling engine runs when a user drags or resizes an **Allocation** bar on the
timescale. It recalculates that allocation's dates, duration, hours, cost and percent
complete; everything above it in the hierarchy is then updated by the rollup engine, not
by the scheduling engine directly.

**A new allocation is calculated as soon as you drop it** (29 Dec 2026). Its hours, cost, actuals and
remaining are worked out against the report date, and the totals of its task, sub-project, project and
portfolio follow at once. There is no need to move the bar or recalculate.

**A milestone is one date.** Its finish is always its start and its duration is 0. A milestone saved
earlier with two dates is corrected when it is moved, when the report date changes, or when you run
**Recalculate All**.

### What Is Updated After Each Action

In Timebars and Costbars every action leaves the bars and the totals above them up to date (29 Dec 2026). You do not
need Recalculate All after working on the canvas.

| You do this | What is updated, without another click |
|---|---|
| Drag or resize a bar | The bar, the bars that move with it, and about a second later the totals above every one of them. A redraw or page reload in between does not lose it |
| Drop a new allocation | Its hours and cost, and the totals above it |
| Change hours, cost or % allocated on a form | The bar, then the totals above it |
| Make a task shorter | Its allocations that have not started and end after the new finish are shortened with it, with their hours and cost. Allocations already started stay as they are |
| Delete a bar | Everything below it goes too, and the totals and WBS order of what is left are updated |
| Drop a bar on another parent | The totals of the old and the new parent, the L1 to L5 names and the WBS order |
| Change the report date | Every bar, then a full recalculation |
| Change a pay rate in the Resource Pool | You are asked whether to use it for the work that remains (see below) |
| Import a file of bars, metadata, baselines or settings, or a full backup | The report-date check and a full recalculation, before the import says it is done |

**A bar that loses its last child goes to 0 hours and cost.** Those numbers were the child's, not typed by hand.
A milestone without hours is not counted as a child here: deleting one changes no hours or cost.
For example, deleting the only allocation of a task clears the task. Planned (budget) hours and cost stay.

**A new pay rate never changes actual cost.** When you save a new rate for a person who has open allocations, the app asks
first. *Use the new rate* applies it to work that has not been done yet: an allocation that has not started takes the new
rate, and one in progress is split at the report date, with the worked part at the old rate and a new allocation for the
rest. *Keep the old rate* leaves the allocations alone. A rate changed in the spreadsheet does not ask.

### Moving and Resizing: Working Days

**The dates drive the duration, and the duration drives the rest** (hours, cost and percent complete). In all three
products a move and a resize follow these rules (29 Dec 2026):

- **A move keeps the duration in work days.** The finish goes around weekends and holidays. A 10 day bar moved
  over a holiday finishes one work day later and is still 10 days long.
- **Only a resize changes the duration.**
- **Every bar that moves along moves by the same number of work days** and keeps its own duration: the bars under it, and
  the tasks linked after it. In Agilebars this works on the timescale; on the Kanban board a card moves alone.
- **A bar dropped on a weekend or a holiday starts on the next work day.**
- **A bar covers its finish day.** A one-day bar starts and finishes on the same day and is one day wide. A bar from
  1 to 2 March has a duration of 2 and is two days wide.

Which bars keep their dates when another bar moves:

| Bar | What happens |
|---|---|
| Pinned, under a Project or Sub-Project that moves | Stays, with its allocations |
| Pinned, linked after a task that moves | Stays |
| Linked after a task that moves, but already started or finished | Stays. Actual dates are history |
| Linked after a task inside a Project or Sub-Project that moves, but outside it | Follows |

Dragging on the canvas, the bulk moves and AI Do all use this one engine, so they give the same dates.

**Agilebars timescale:** every task that moves is checked against the report date, and its card goes to the matching lane
with the right hours and percent complete. A card in **Backlog** that only moves along gets new dates and stays in Backlog,
because it is not in the sprint. Drag that task itself and it leaves Backlog.

### Scenario Detection

The engine reads the allocation's `tbStart` and `tbFinish` dates, converts them to JavaScript Date objects, then compares against `apStatusDate` (the user's status/report date) to determine which of three scenarios applies:

| Condition | Scenario |
|-----------|----------|
| `dStart <= statusDate` AND `dFinish > statusDate` | **In Progress** |
| `dFinish <= statusDate` | **Completed** |
| `dStart > statusDate` | **Not Started** |

**The report date means the evening of that day** (29 Dec 2026). A bar that finishes on the report date is complete, and a bar
that starts on it has one day done. The Report Date line on the canvas is drawn at the start of the day, so the work of
the report date itself is the one day to the right of the line. Work days leave out weekends and the
Standard Holidays in all three scenarios. The drag, the resize, the allocation form, the report-date
sweep and AI Do all use the same engine core (`tbschedulingengineCore.js`), so they always give the same
numbers. Cost is always priced from the work just worked out, never from the value stored before.

### Scenario 1 — In Progress

The allocation has started but not yet finished. The actual start is locked to the bar's start date; actual finish remains empty.

**Standard (no override):**
```
tbDuration         = working days (dStart → dFinish)
tbADuration        = working days (dStart → statusDate)
tbRemainingDuration = tbDuration - tbADuration
tbWork             = tbCalendar × (tbPercentTimeOn / 100) × tbDuration
tbAWork            = tbCalendar × (tbPercentTimeOn / 100) × tbADuration
tbWorkRemaining    = tbCalendar × (tbPercentTimeOn / 100) × tbRemainingDuration
tbCost             = tbWork × tbPayRate
tbACost            = tbAWork × tbPayRate
tbCostRemaining    = tbWorkRemaining × tbPayRate
tbPercentComplete  = (tbWork - tbWorkRemaining) / tbWork × 100
tbAStart           = dStart (formatted DD-MMM-YYYY)
tbAFinish          = "" (not yet finished)
```

**Override path** (`tbSchEngOverride = "Overridden"`): The user has manually fixed `tbWorkRemaining`. The engine respects that stored value instead of recalculating it from duration:
```
tbAWork            = tbCalendar × (tbPercentTimeOn / 100) × tbADuration
tbWorkRemaining    = stored value (not recalculated)
tbWork             = tbWorkRemaining + tbAWork
tbCost/tbACost/tbCostRemaining recalculated from the above
tbPercentComplete  = tbAWork / tbWork × 100
```

### Scenario 2 — Completed

The bar finishes on or before the status date. The allocation is 100% done.

```
tbAStart           = dStart (formatted DD-MMM-YYYY)
tbAFinish          = dFinish (formatted DD-MMM-YYYY)
tbDuration         = working days (dStart → dFinish)
tbADuration        = tbDuration
tbRemainingDuration = 0
tbWork             = tbCalendar × (tbPercentTimeOn / 100) × tbDuration
tbAWork            = tbWork
tbWorkRemaining    = 0
tbCost             = tbWork × tbPayRate
tbACost            = tbCost
tbCostRemaining    = 0
tbPercentComplete  = 100
```

### Scenario 3 — Not Started

The bar's start date is after the status date. No actual progress exists.

```
tbAStart           = "" (not started)
tbAFinish          = "" (not started)
tbDuration         = working days (dStart → dFinish)
tbRemainingDuration = tbDuration
tbWork             = tbCalendar × (tbPercentTimeOn / 100) × tbDuration
tbAWork            = 0
tbWorkRemaining    = tbWork
tbCost             = tbWork × tbPayRate
tbACost            = 0
tbCostRemaining    = tbCost
tbPercentComplete  = 0
```

### Key Allocation Fields Used by the Engine

| Field | Role |
|-------|------|
| `tbCalendar` | Work hours per day for this resource |
| `tbPercentTimeOn` | Percentage of time allocated to this task (0–100) |
| `tbPayRate` | Hourly cost rate — used to derive all cost fields from work hours |
| `tbSchEngOverride` | `"Overridden"` locks `tbWorkRemaining` against recalculation |

### The allocation form

The small icon on an allocation bar (`drawCsEditPupForm`) opens the allocation form. It is the only place
that changes how an allocation's hours are worked out. It has three inputs:

| Input | Field | Effect |
|---|---|---|
| Workday | `tbCalendar` | Hours a day this person works (usually 8) |
| % allocated | `tbPercentTimeOn` | Share of the workday on this task. 10 h × 50 % = 5 h a day |
| Hours to go | `tbWorkRemaining` + `tbSchEngOverride = "Overridden"` | Locks the hours still to go; total = actual + hours to go |

Total hours = hours a day × the **whole** duration in work days; actual hours = hours a day × the work
days from the start up to and including the report date; cost = hours × pay rate. Each change is saved at once and the
bar's work, cost and % are recalculated and rolled up. Changing the workday or % allocated on an
in-progress allocation also changes the hours already worked, because the rate applies to the whole bar.
Hours to go is the input that keeps them.

After the scenario calculation completes, results are written back to IndexedDB via `UpdateProgressHoursCalculator()` (called from the drag/resize path in `tbschedulingengine.js`; the allocation popup form path fills the form via `initSchEngForm()`), and the rollup engine then propagates the updated totals up the hierarchy chain.

---

> **Important — Progress is Calculated Against the Status Date, Not Today's Date:**
> The engine always compares bar positions against `apStatusDate` — the status or report date set by the user in the admin panel — not against the current calendar date. This is a deliberate project management discipline, not a technical limitation.
>
> In formal project management, schedules are updated on a defined reporting cycle: weekly, fortnightly, or monthly. The status date is the agreed "as of" date for that cycle — the point in time at which the team has collectively assessed progress and recorded actuals. Using today's date instead would mean that the same schedule opened on a Monday shows different percent complete, actual hours, and remaining work than it does on a Friday, even if no update has been made and no real work has been recorded. Reports sent to a steering committee or PMO would not match the numbers the PM sees in the tool, and trend analysis across reporting periods would become unreliable because the reference point keeps drifting.
>
> By anchoring all calculations to a fixed status date, the platform ensures that every report, chart, and rollup total reflects a consistent snapshot: what the project looked like as of that date. The PM advances the status date at the start of each new reporting period, updates the schedule, and the next snapshot is produced cleanly.
>
> Note: The Agilebars Kanban board offers an optional setting (`apABuseStatusDate`) that allows teams to use today's date instead of the status date, for teams that prefer to update progress continuously rather than on a fixed reporting cycle.

---

## 7. Predecessor & Constraint Logic

### Predecessor (`tbPredecessor`)

A bar can follow one or several other bars. The `tbPredecessor` field holds the `tbID` of each bar that must finish first, with a comma and a space between them, for example `T05, T07`. Every link is **Finish-to-Start**: the successor starts after its predecessor finishes. The field is `""` when there is no predecessor.

**The predecessor that finishes last sets the date.** A milestone that follows T05 (finish 12 March) and T07 (finish 19 March) is driven by T07:

- Move T05 by a few days and the milestone stays, as long as T05 still finishes before T07.
- Move T07 and the milestone moves by the same number of work days.
- Move T05 past T07 and the milestone moves by the work days that the latest finish moved.

**Ways to add or remove a link:**

- **Canvas:** drop the task or milestone on the right-hand end of another task. Drop it on a second and a third task to add more links. Drop it again on a task it already follows to remove only that link. The message has an **Undo** button.
- **Grids and Core Form:** click the Predecessor field. Bars that are linked already have a tick. Pick a bar to add it, pick a ticked one to remove it.
- **Spreadsheet:** type the IDs with a comma and a space between them (`T05, T07`). With the space, Excel keeps numeric IDs as text (`12, 15`) and does not read them as one number.
- **AI Do:** *"link go-live after T05 and T07"*.

A link that would make a circle (A follows B while B already follows A, directly or through other bars) is refused with a message.

Predecessors are supported on **Projects (L2)** and **Tasks, Milestones, and Gates (L4)**. Sub-Projects (L3), Allocations (L5), and Portfolios (L1) do not carry a predecessor reference in their rendered bar HTML and will not display connector lines even if a value exists in `tbPredecessor` on the underlying record.

### Constraint Type (`tbConstraintType`)

The `tbConstraintType` field controls whether a bar's position is locked against movement caused by a predecessor cascade. The meaningful value is:

| Value | Effect |
|-------|--------|
| `"Pinned"` | The bar is locked. A predecessor cascade will not move it. A pin icon is rendered on the bar. |
| `""` (empty) | No constraint. The bar moves freely and participates in predecessor cascades normally. |

Pinning is useful when a task has a hard deadline or a fixed contractual date that must not drift when upstream bars are rescheduled.

### Connector Rendering

When the timescale draws bars, each bar element receives `data-pred` and `data-tbid` HTML attributes. After rendering, `tbCanvas.js` iterates the bar elements, reads `data-pred` on each successor, looks up each predecessor element by `id="key{tbID}"`, and draws one connector line per predecessor. If the predecessor element is not found in the current view (filtered out or off-screen), the connector is silently skipped.

### The Project Finish Milestone and Work Past the Project's Finish

*Timebars and Costbars.* Every new Project gets a milestone called **Project Finish**, on the finish of the Project bar. It is made when you
create the Project with the Creator Bars or AI Create. Projects you already have, or import, are left as they are: add one with the Milestone
Creator Bar and give it that name. It counts as a bar in your license.

The milestone follows the Project bar: move or resize the bar and the milestone moves to its new finish, unless you have **pinned** it.

When you move or stretch work so that it ends after the Project's finish, this happens:

| Project Finish milestone | What the app does |
|---|---|
| **Not pinned** | Moves the milestone later, stretches the Project bar to cover the work, and tells you the new finish |
| **Pinned** | Changes neither the milestone nor the Project bar. A message says which work runs past the pinned finish and that it is now on the critical path. You decide: move or shorten the work, or agree on a later finish and move the milestone. **Critical path** in the message opens the report |
| **None** | Stretches the Project bar and tells you. If the Project bar itself is pinned, it stays and you get the pinned message |

- Moving the work back does not make the Project bar shorter. Use Undo, or resize the bar.
- If you make the Project bar shorter than its work, it stays as you set it, and a message lists the work that runs past it.
- Portfolio and Sub-Project bars are not stretched. Critical Path Analysis lists work past them and can stretch them.
- The baseline never changes.

**Best practice:** link the last task of every path to Project Finish, so every path ends in one place. When the finish is agreed with your customer or
sponsor, pin the milestone to that date. Trend capture and Earned Value need the milestone in the baseline, so baseline the Project after you create it.

### Important — Project Scheduling Light

Traditional project scheduling tools support four dependency relationship types: **Finish-to-Start (FS)**, **Start-to-Start (SS)**, **Finish-to-Finish (FF)**, and **Start-to-Finish (SF)**, each optionally combined with a positive or negative lag value. This platform intentionally implements a simplified subset of that model.

Only **Finish-to-Start** relationships are supported. There is no lead or lag field to fill in. You make a gap or an overlap by hand: drag the successor to where it should start, a few days after its predecessor finishes, or a few days before. In AI Do you can say it in work days: *"add 2 days lag after T-104"*. The app keeps that gap or overlap when the predecessor moves, because the successor moves by the same number of work days. Finish-to-Finish and Start-to-Finish relationships are not supported, as Finish-to-Finish is rarely practical in day-to-day scheduling and Start-to-Finish is almost never used in practice.

When a **Task**, **Milestone** or **Gate** is moved or resized on the timescale, the engine moves every bar linked after it, through the full chain. Each successor moves by work days and keeps its own duration, so a gap or an overlap you made stays. A successor that has been **Pinned** will not move regardless of what its predecessor does — the pin takes priority. A successor that has started or finished stays too. Dragging a **Project** bar moves the tasks in it, but not the Projects linked after it. The connector line on Project bars is a visual reference, and Project-level successors must be rescheduled by hand.

This approach is called **Project Scheduling Light** — enough dependency structure to communicate sequence and intent clearly on the timescale and in reports, without requiring teams to manage the complexity of a fully automated predecessor network across all levels of the hierarchy.

---

## 8. Where the Full Field List Lives

Every field in the system is a row in the **`tbSchema`** store, and you read it in the
application rather than here: **Report Menu → Other → Schema Values**.

For each field it gives you the internal name, its label, **what it is for**, the picklist
it draws from and whether that picklist is a tag list or the live resource pool, its data
type, whether it is mandatory, whether it is validated, and which spreadsheet sheet it
belongs to. It is filterable by sheet and by picklist, and its purpose column is
full-text searchable.

That report is the field reference. A field list printed into a guide would start drifting
from the product the day it was written; the report cannot.

**The related stores, in one line each:**

| Store | What it holds |
|---|---|
| `tbTimebars` | every bar — the scheduling backbone |
| `tbMetaData` | the extended fields for each bar, joined on `tbMDID` = `tbID` |
| `tbBaseline` | point-in-time snapshots: each row is a copy of a `tbTimebars` row plus chosen `tbMetaData` fields and four `bl` fields (section 12) |
| `tbResources` | the resource pool, one row per person or generic role. L5 Allocations link to it through `tbResID` |
| `tbTags` | every picklist value, grouped by `tbTagGroup`, each group pointed at a field by `tbTagTbInternalName` |

The picklists and their values are documented in the *Forms, Reports and Graphs Guide*;
the stores and how they move in and out of the product are in the *Data Synchronization,
Backup, Recovery and Retention Guide*.

---

## 9. What Recalculate All Does

**Recalculate All** is the single button that puts every derived value back in step. It
matters because data arrives from three directions — typed in the app, generated by AI,
synced from a workbook — and only the first of those keeps the derived fields current as
it goes.

It runs in this order, and the order is the point: each step feeds the next. First, every bar is checked against
the **report date**, as when you change the report date: actual dates, progress and remaining values are brought
up to date, and a milestone with two dates gets one. In Agilebars this happens only when *Use Status Date* is
Yes, and cards then move to the lane that fits their dates (Backlog cards stay). Then:

| # | Step | What it fixes |
|---|---|---|
| 1 | **Consistency check** | on every childless L4–L1 row, treats forecast and actual work and cost as the truth and corrects the remaining and percent-complete fields to match. Runs **first**, so corrected leaf values feed the rollup in the same pass. Allocations are left alone — they belong to the scheduling engine |
| 2 | **Cost and work rollup** | sums the six cost and work fields bottom-up in a single pass, and derives each parent's percent complete from its fresh totals |
| 3 | **Hierarchy names** | clears and rewrites the `tbL1`–`tbL5` breadcrumb fields by walking `tbSelfKey2` up the tree |
| 4 | **WBS ordering** | regenerates `tbHierarchyOrder`, the five-segment sort path |
| 5 | **Grouping fill-down** | empty grouping fields inherit the nearest tagged ancestor's value, so reports do not group everything as untagged. Runs after the ordering is fresh and before the rebuild below, so the joined rows carry the filled values |
| 6 | **Joined table rebuild** | rebuilds `tbMdJoined`, the cached join of bars and metadata that every report reads |

**Run it after** any AI generation and any bulk edit, and before exporting or trusting a portfolio total.
An import runs it for you, and Publish waits for it to finish. Running it twice changes nothing the
second time; every step is idempotent.

> **Resource calculations are not part of this.** The weekly resource demand figures
> behind the charts and grids are rebuilt separately, so a resource chart that looks stale
> after a Recalculate All needs its own refresh rather than another run of this.

> **There is no separate Recalc to Report Date link any more** (29 Dec 2026). Recalculate All does its work, and
> so does changing the report date. Bars are not rescheduled: start and finish dates stay where you put them.

## 10. Values the Code Depends On

This section replaces the old *Picklist Values Locked By Code* document and the
old *System-Reserved Metadata Fields and Values* section, which said similar
things in different words and had both drifted from the product.

**144 values across 46 picklists are locked.** Twelve picklists are locked
end to end. Every locked value is shown in **bold** in the A–Z reference in
the picklist reference in the *Forms, Reports and Graphs Guide*, so there is one list to read rather than two to reconcile.

### The picklists whose meaning is not obvious

Most locked values explain themselves. These do not, and getting them wrong is
expensive:

| Picklist | Field | Why the exact text matters |
|---|---|---|
| **tbType** | `tbType` | Tells the scheduling engine whether a row is a Project, Task, Milestone or Allocation. Everything downstream branches on it. |
| **SubType** | `tbSubType` | Turns a Task into a Risk, Issue or CR. The Risks & Issues module, and the health rules in section 7, find their rows by this value. |
| **Timebar Status** | `tbMDStatus` | Drives the whole PPM pipeline — what counts as a proposal, in-flight work, or closed. `Rejected`, `On Hold` and `Blocked` also make a row immune to the status automation. |
| **Schedule Status** | `tbMDHealth` | The word behind the schedule colour. Section 6 maps each value to a colour by exact text. |
| **Escalation Level** | `tbMDEscalationLevel` | `Executives` and `Directors` push a project's scope, risk or issue health straight to Red, and drive Enterprise Dashboard notifications. |
| **Budget Estimate** | `tbMDROMEstimate` | Band names are parsed as money ranges, used as the fallback when Budget Cost is zero in the PPM select/kill process. |
| **Risk Probability**, **Risk Impact** | `tbMDProbability`, `tbMDImpact` | Each value carries a hidden 1–5 weight **held in code, not in sort order**. Rename one and risks stop scoring — see the warning below. |
| **Labour Type** | `tbResLabourType` | `Human` is what makes a resource appear in every people-picker; `Generic` and `Human` split the supply-and-demand analysis. |
| **Health Cost/Hours/Issues/Overall/Risk/Schedule/Scope** | `tbMDHealth*` | `Green`, `Yellow`, `Red`, `Not Assessed` are matched exactly to select an indicator colour. There is no `Grey` — grey is how `Not Assessed` renders. |
| **Executive Commitment** | `tbMDSeniorLevelCommitment` | Feeds PPM scoring and notification thresholds. |
| **Show In Reports** | `tbMDShowIn` | Each value is a report filter. A renamed value silently removes rows from that report. |

> **Risk Probability and Risk Impact deserve a specific warning.** The 1–5 weights
> behind them are an explicit map in the code, deliberately *not* taken from the
> tag sort order — because `Not Assessed` shares a sort order with the worst value
> in both lists, and taking sort order would score an unassessed risk as the worst
> possible one. The consequence for you: **renaming a probability or impact value
> stops it scoring altogether**, and the risk silently reads 0 / Not Assessed. Add
> values freely; do not rename the five in each list.

### Why this list can drift, and what to do about it

The lock list is maintained alongside the code, and the picklist values are
maintained in the spreadsheet. Nothing automatically checks one against the
other, and they have gone out of step before — the `Part-time Full-time` rename
detached two values the portfolio report still branches on, and left the
resource form's picker opening empty for months.

Two things protect you:

- **Config Integrity** after every import.
- The A–Z in the picklist reference in the *Forms, Reports and Graphs Guide* is **generated from the live data**, so a value that has
  been renamed away simply stops appearing in bold rather than sitting in the
  documentation as a value that no longer exists.

---

---

## 11. Status and Health Automation

The product can set status, stage, phase, schedule status and all seven health
indicators for you, across the whole database, from the dates, baselines, budgets
and risk register you already hold. This section documents what each button does.

**Where:** the buttons sit on the **Core Form** and on the **CS status form**.

| Button | Sets | On |
|---|---|---|
| **Update Status** | Status, PPM Stage, PMI Phase, Schedule Status | Projects and Sub-Projects (all four); Tasks, Milestones, Allocations (Status only) |
| **Sch Status** | Schedule Status | Projects, Sub-Projects, Tasks, Milestones, Allocations |
| | …and the Health Schedule colour | Projects and Sub-Projects only — it is the only level the colour is reported on |
| **Cost Hours** | Health Cost, Health Hours | Projects and Sub-Projects |
| **RIC** | Health Scope, Health Risk, Health Issues | Projects and Sub-Projects |
| **Overall** | Portfolio rollup, then Health Overall | Portfolios, Projects, Sub-Projects |
| **Run All** | all five, in the correct order, in one pass | everything |

**Run All before sending reports to management.** The buttons can be pressed
individually and in any order, but Overall reads what the others wrote, so
running them out of order gives an Overall based on stale inputs.

### What automation never touches

- **A row whose Status is `Rejected`, `On Hold` or `Blocked` is skipped
  entirely.** Somebody put it there deliberately; nothing automatic moves it out,
  and skipping the whole row means it can never end up half updated.
- **Actual work and actual cost are never rewritten.** The automation reads them.
- Every indicator is recomputed from current state on every run, so a withdrawn
  escalation or a corrected date moves a project back *down* as readily as up.
  Nothing gets stuck on Red.

### Update Status — lifecycle from the actual dates

A row's state is read from its actual dates alone:

| The row has | State | Status | Stage | Phase | Schedule Status |
|---|---|---|---|---|---|
| no actual dates | Not started | `New` | `1 Proposed` | `Initiating` | `Not Assessed` |
| an actual start | Started | `In progress` | `6 Delivering` | `Executing` | `On schedule` |
| an actual finish | Finished | `Closed` | `8 Closed` | `Closing` | `Completed` |

On Projects and Sub-Projects all four fields move together, so the row always
reads consistently. On Tasks, Milestones and Allocations **only Status** is set —
stage, phase and schedule status are left alone.

### Sch Status — schedule health

Two methods, tried in order:

**With a baseline** — compares forecast finish against baseline finish. The
tolerances scale with the length of the item, because five days late on a
three-week task is not the same event as five days late on a two-year programme:

| | Default |
|---|---|
| Slip tolerance | the greater of **3 days** or **5%** of baseline duration |
| Late tolerance | the greater of **10 days** or **10%** of baseline duration |

| Result | When |
|---|---|
| `Early` | earlier than baseline by more than the slip tolerance |
| `On schedule` | within the slip tolerance either way |
| `Slipping` | late, but within the late tolerance |
| `Late` | later than the late tolerance |
| `Completed` | the row has an actual finish — this wins over everything |

**Without a baseline** — it can only see what is already overdue against the
Report Date, which is a genuinely different question. So it returns `Late` or
`Not Assessed` and never `Early` or `Slipping`. Work still ahead of the Report
Date stays `Not Assessed` rather than being flattered with an "On schedule" there
is no evidence for.

The **Health Schedule** colour is a pure projection of the word, so the two can
never disagree: Early and On schedule and Completed are Green, Slipping is
Yellow, Late is Red, Not Assessed is grey.

Each run tells you which method it used. If it reports that no baselines were
found, every schedule status on that run came from the Report Date alone —
useful, but not schedule variance. **Set a baseline to get the real answer.**

### Cost Hours — cost and hours health

Two questions, combined, with the **worse of the two** winning:

- **Variance** — is the forecast bigger than the plan? An estimating question.
  The plan is the baseline if there is one, otherwise the entered Budget Cost or
  Budget Hours. Green within 5%, Yellow within 15%, Red beyond — with an absolute
  floor (**5,000** currency units, **40** hours) so a small project's rounding
  noise does not read as an overrun.
- **CPI** — are we burning faster than we are earning? An execution question,
  meaningful only once something has actually been spent. Green at 0.95 and above,
  Yellow at 0.85, Red below.

Two safeguards worth knowing, because they are what stop a dashboard lying:

- **With neither a baseline nor a budget the answer is `Not Assessed`, never
  Green.** A brand-new project reporting green cost health is the most common way
  a portfolio dashboard misleads.
- **Below 15% complete, a variance-driven Red is reported as Yellow.** Early on, a
  forecast above plan is an estimate revision rather than an overspend — attention,
  not alarm. A genuinely bad CPI still shows Red at any percent complete, so
  nothing is hidden.

### RIC — scope, risk and issue health

Each of the three indicators counts the Change Requests, Risks or Issues beneath
the project. A row stops counting once its Status is `Closed` or `Rejected`.

| Result | When |
|---|---|
| `Not Assessed` | the register is empty — no items of that kind at all |
| `Green` | items exist and none are open |
| `Yellow` | an open item is escalated to the **Project Office**, or **3 or more** remain open |
| `Red` | an open item is escalated to **Executives** or **Directors**, or a risk is marked `Escalated` |

### Overall — the summary indicator

First, **Portfolios take their six indicators from their Projects** — the worst
reading among them. Sub-Projects are deliberately excluded, because their costs
already roll into the Project totals and their risks are already counted at
Project level; reading them again would count the same problem twice. A Portfolio
with no Project in progress stays `Not Assessed` rather than claiming health it
has not earned.

Then Health Overall is set from the other six indicators on the same row:

| Result | When |
|---|---|
| `Red` | **any** indicator is Red, or **4 or more** are Yellow |
| `Yellow` | 1 to 3 indicators are Yellow |
| `Green` | all assessed indicators are Green |
| `Not Assessed` | no indicator has been assessed |

Indicators reading `Not Assessed` are excluded from the count entirely, so an
unassessed dimension neither dilutes nor inflates the result. Zero assessed
dimensions gives `Not Assessed`, never a confident green built on no evidence.

### Tuning the thresholds

Every threshold above is a default, and every one can be overridden per install
through an **`apMetadataRules`** JSON value on the admin panel row. Absent or
unparseable, the defaults apply — so a malformed entry degrades to standard
behaviour rather than breaking anything.

| Key | Default | Controls |
|---|---|---|
| `slipDaysMin` / `slipPct` | 3 / 0.05 | Slipping tolerance |
| `lateDaysMin` / `latePct` | 10 / 0.10 | Late tolerance |
| `costGreen` / `costYellow` | 0.05 / 0.15 | cost variance bands |
| `costMateriality` | 5000 | absolute floor below which cost variance is ignored |
| `hoursGreen` / `hoursYellow` | 0.05 / 0.15 | hours variance bands |
| `hoursMateriality` | 40 | absolute floor, in hours |
| `cpiGreen` / `cpiYellow` | 0.95 / 0.85 | earned-value bands |
| `evEarlyPct` | 15 | percent complete below which variance cannot force Red |
| `ricYellowCount` | 3 | open items before an unescalated register goes Yellow |
| `overallYellowToRed` | 4 | Yellow count that forces Overall to Red |

### The dependency you must not break

Every value in the tables above — `In progress`, `On schedule`, `Executives`,
`Green` — is matched by **exact text** against the picklists. The automation
writes the value, and the picker has to be able to offer the same value back to
the user afterwards.

> **Rename one of these values and the automation stops working on that field**,
> silently. They are locked for exactly this reason (section 4). Note the
> lower-case second word in `In progress` and `On schedule`; they are not
> `In Progress` or `On Schedule`.

---

## 12. Baselines

A baseline is a snapshot of the plan that progress is measured against. Every report,
baseline bar and health rule in the product reads **one** baseline per bar: `BL01`.
Up to three earlier baselines are kept beside it as `BL02`, `BL03` and so on.

### What a baseline row holds

Each row in `tbBaseline` is a copy of the bar's `tbTimebars` row (dates, duration, work,
cost, percent complete and the rest), plus:

- the bar's metadata at that moment — health indicators, status, stage, phase, priority,
  risk and assessment scores and other short fields — under the same names as in
  `tbMetaData` (`tbMDStatus`, `tbMDHealthOverall` …). Long rich-text fields are not copied;
- `blTakenOn` — date and time the baseline was taken;
- `blTakenBy` — who took it;
- `blSource` — `manual` (popup or CS form) or `aido` (AI Do);
- `blNote` — the reason, if one was typed (for example `CR-12 approved`).

The row's ID is the slot plus the bar's ID: `BL01:A007` is the active baseline of bar
`A007`, `BL02:A007` the one before it.

### The Baseline popup

Right-click a Project, Sub-Project, Task or Allocation bar (or the row icon in a table) and pick
**Baseline…**. The **Set Baseline!** button on the CS form opens the same popup.
Everything in it covers the bar and every bar below it. The top line says which baseline is in use,
when it was taken and how many earlier ones are kept.

**Set a new baseline.** Type an optional reason in **Note** (for example `CR-12 approved`) and click
**Set Baseline**. The **Replace the current baseline** box decides what happens:

| Replace box | What happens |
|---|---|
| ticked (default) | a new `BL01` is taken for every bar. The previous `BL01` is kept as the next earlier slot (`BL02`, `BL03` …). Only three earlier slots are kept, so the oldest is deleted when a fourth is made |
| not ticked | only bars that have no baseline yet get one, such as tasks added since; nothing else changes |

Set Baseline always asks before it writes. The question says how many bars it covers, which slot the
current `BL01` moves to, and names any earlier baseline that will be deleted. Cancel changes nothing.

Slot numbers only go up, so a higher number is a more recent earlier baseline; **Taken on** gives the date.

**Baselines table.** One line per slot: when, who, note, number of bars, and the bar's finish and cost
in that baseline. `BL01` is marked *in use*.

| Action | Result |
|---|---|
| **Make active** (on `BL02`, `BL03` …) | that baseline becomes `BL01`; the current `BL01` takes its slot, so you can switch back |
| **Delete** | deletes that slot for these bars |
| **Clear BL01** | deletes `BL01`; earlier baselines are kept and the bars show no baseline |
| **Clear BL01 and use the newest earlier one** | deletes `BL01` and moves the newest earlier slot into `BL01` |
| **Clear all** | deletes every slot for these bars |

Every action asks first. Deletes cannot be undone from the popup. Bars added after a baseline was taken
have no row in it; after **Make active** they show no baseline, which is what that date looked like.

### AI Do

AI Do can do the same from plain words on a right-clicked bar: *"baseline this project, CR-12
approved"*, *"which baselines does this project have"*, *"make BL02 the active baseline"*,
*"clear the baseline"*. If a new baseline would delete an earlier one, AI Do asks first. Its Undo covers baselines.

### Reports

In the **General Tabular View** (Report Menu > Project), the column set **Variance Columns Standard** shows the variance columns plus Overall Health and Status
as they were at baseline time (`BL Overall Health`, `BL Status`, `BL Sch. Status`) next to
their values now, and `BL Taken On` and `BL Note`.

---

*End of guide.*

---

## 13. AI Do and the Scheduling Engine

AI Do (right-click a bar → AI Do) changes the schedule only the way the app itself would. Each bar
follows one rule, decided by what sits beneath it:

| Mode | Bars | Hours and cost come from | AI Do may set |
|---|---|---|---|
| **A** Allocation | L5 Allocation | The engine (section 6) | Dates, % allocated, workday, hours to go, person |
| **E** Engine-driven | A Task (or L3 / L2) whose children are only Allocations | The rollup of its allocations | Dates only; a % complete moves the finish and AI Do says what % that gives |
| **M** Manual | A Task, Sub-Project, Project or Portfolio with no children | Typed by hand (section 5) | Dates and work, cost, actuals, remaining, % |
| **R** Rollup | Any row with child Tasks or Sub-Projects | The rollup of its children | Dates only |
| **K** Milestone | Milestone, Gate | None | Its date, and done |

- AI Do moves bars with the same engine as a drag: by work days, keeping each duration. A moved bar takes its children with it, a moved Task
  moves its linked successors (Pinned bars and successors that have started keep their dates), and a resized Task trims or stretches
  the allocations that ended with it.
- On a mode M row, more hours never raises cost (there is no pay rate below an allocation); AI Do warns
  that cost did not change. A % alone does not move the dates.
- Asking for more hours on an allocation keeps the dates and workday and raises % allocated. If that needs
  more than 100 %, AI Do offers buttons: finish later, a longer workday, or hours to go.
- Work that ends past its Project follows the Project Finish rules in section 7. A child past its Sub-Project or Portfolio is listed, not
  stretched. An allocation past its Task stretches the Task.
- Rows pasted from a spreadsheet follow the same rules, row by row.
- After every Run the critical path of the touched projects is measured again: broken links, new negative
  float, a longer longest path and work past the project finish are listed, and `tbFloat` / `tbFreeFloat`
  are saved.

Details, examples and the paste columns: [AI Guide](Common_14_AI_Guide.md#part-1-ai-do).
