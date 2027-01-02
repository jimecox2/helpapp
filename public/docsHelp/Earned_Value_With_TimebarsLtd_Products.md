# Earned Value with Timebars Ltd. Products

**Earned Value Management for sprints, traditional projects and project portfolios, using Agilebars, Timebars and Costbars**

*A guide for project offices, project managers and sponsors who want Earned Value reporting without the cost and overhead of a full government-grade EVMS.*

---

## Table of Contents

1. [Who This Guide Is For](#1-who-this-guide-is-for)
2. [Earned Value in Ten Minutes](#2-earned-value-in-ten-minutes)
3. [Why Earned Value Is Hard, and What We Did About It](#3-why-earned-value-is-hard-and-what-we-did-about-it)
4. [The Earned Value Pipeline: Plan, Baseline, Status, Publish, Capture, Report](#4-the-earned-value-pipeline-plan-baseline-status-publish-capture-report)
5. [The Foundations Shared by All Three Products](#5-the-foundations-shared-by-all-three-products)
6. [The Earned Value Report](#6-the-earned-value-report)
7. [Agilebars: Earned Value in Sprints](#7-agilebars-earned-value-in-sprints)
8. [Timebars: Earned Value in Traditional Project Management](#8-timebars-earned-value-in-traditional-project-management)
9. [Costbars: Earned Value in Project Portfolio Management](#9-costbars-earned-value-in-project-portfolio-management)
10. [Choosing Your Level of Rigour](#10-choosing-your-level-of-rigour)
11. [Rolling It Out: a Step-by-Step Plan](#11-rolling-it-out-a-step-by-step-plan)
12. [The Monthly (or Weekly) Reporting Cycle](#12-the-monthly-or-weekly-reporting-cycle)
13. [Handling Change: Re-baselining the Right Way](#13-handling-change-re-baselining-the-right-way)
14. [How the Products Line Up with the EIA-748 Guidelines](#14-how-the-products-line-up-with-the-eia-748-guidelines)
15. [What the Products Do Not Do, and How to Cover It](#15-what-the-products-do-not-do-and-how-to-cover-it)
16. [Frequently Asked Questions](#16-frequently-asked-questions)
17. [Glossary](#17-glossary)
18. [Further Reading](#18-further-reading)

---

## 1. Who This Guide Is For

Earned Value Management (EVM) is the most widely recognised way to answer three questions about a project with numbers rather than opinions:

- **Are we where we planned to be?** (schedule performance)
- **Are we getting the work we paid for?** (cost performance)
- **Where will we finish, and at what cost?** (forecast)

Large defence and government contracts require a formally validated Earned Value Management System (EVMS) that meets all 32 guidelines of the EIA-748 standard. Most organisations do not need that. They need the **discipline** of Earned Value (a fixed baseline, honest progress, regular measurement, controlled change) without a team of analysts, a separate cost tool and a month-end reconciliation exercise.

This guide is for:

- **Small and mid-size organisations** that want Earned Value reporting for their own management, for a client, or because a contract asks for "EVM-style" reporting without requiring a validated EVMS.
- **Project offices (PMOs)** that want one consistent way of measuring progress across agile teams, traditional projects and a portfolio.
- **Project managers** who are asked for SPI and CPI and want them to come out of the plan they already keep, not out of a spreadsheet built the night before the steering committee.
- **Organisations working towards a formal EVMS** that want to build the habits first, on lighter tools, before they invest in a validated system.

It covers all three Timebars Ltd. products, each of which uses Earned Value in its own way:

| Product | Typical use | How progress is earned |
|---|---|---|
| **Agilebars** | Scrum and Kanban teams running sprints | Cards move across the Kanban lanes and earn fixed percentages (0 / 25 / 75 / 100) |
| **Timebars** | Traditional, schedule-driven project management with named resources | The scheduling engine calculates hours and cost from resource allocations against the report date |
| **Costbars** | Project Portfolio Management (PPM) | The same engine as Timebars, read in cost, rolled up into portfolios and fed into portfolio governance |

All three share one Earned Value report in **Timebars Cloud**, so a PMO reads a sprint backlog, a construction project and an IT programme with the same measures, the same colours and the same rules.

---

## 2. Earned Value in Ten Minutes

Earned Value compares three numbers, all measured against one fixed plan (the **baseline**) at one moment in time (the **report date**, also called the status date or data date).

| Measure | Also called | Question it answers |
|---|---|---|
| **PV** – Planned Value | BCWS (Budgeted Cost of Work Scheduled) | How much work did the plan say would be done by the report date? |
| **EV** – Earned Value | BCWP (Budgeted Cost of Work Performed) | How much of the planned work has actually been done, valued at its planned budget? |
| **AC** – Actual Cost | ACWP (Actual Cost of Work Performed) | What did the work done so far cost (or how many hours did it take)? |
| **BAC** – Budget at Completion | | What is the whole job budgeted at? |

From those four come the variances and indices:

| Measure | Formula | Good | Bad |
|---|---|---|---|
| **SV** – Schedule Variance | EV − PV | ≥ 0 | negative: behind plan |
| **SPI** – Schedule Performance Index | EV ÷ PV | ≥ 1.0 | below 1.0 |
| **CV** – Cost Variance | EV − AC | ≥ 0 | negative: over budget |
| **CPI** – Cost Performance Index | EV ÷ AC | ≥ 1.0 | below 1.0 |
| **EAC** – Estimate at Completion | BAC ÷ CPI | ≤ BAC | above BAC |
| **ETC** – Estimate to Complete | EAC − AC | | |
| **VAC** – Variance at Completion | BAC − EAC | ≥ 0 | negative |
| **TCPI** – To-Complete Performance Index | (BAC − EV) ÷ (BAC − AC) | ≤ 1.0 | above 1.0: the rest must go better than planned |

### A worked example

A project is budgeted at **1,000 hours** over 10 weeks (BAC = 1,000). At the end of week 5:

- The plan said 500 hours of work would be done: **PV = 500**.
- The project is 40% complete: **EV = 1,000 × 40% = 400**.
- The team has spent 450 hours: **AC = 450**.

So **SV = −100** and **SPI = 0.80** (the project has done 80% of the work it planned to have done) and **CV = −50** and **CPI = 0.89** (each hour spent has produced 0.89 hours of planned work). At this rate the job will take about **1,000 ÷ 0.89 = 1,125 hours** (EAC), a **VAC of −125 hours**.

### Earned Schedule: forecasting the finish date

Classic SV is measured in money or hours, not days, and it has a well-known flaw: on a late project, SV always returns to zero at the end, because eventually all the planned work is earned. A project that finishes three months late ends with SV = 0 and SPI = 1.0.

**Earned Schedule** (Walt Lipke, now published by PMI and part of most EV practice) fixes this by asking: *on what date did the plan expect to have earned what we have earned now?*

| Measure | Meaning |
|---|---|
| **ES** – Earned Schedule | The date by which the plan expected today's EV to be reached |
| **AT** – Actual Time | Work days from the baseline start to the report date |
| **SV(t)** | ES − AT, in work days. Negative means behind |
| **SPI(t)** | ES ÷ AT. Below 1.0 means behind |
| **Projected finish** | Baseline start + (planned duration ÷ SPI(t)) work days |

In the worked example, if the plan expected 400 hours to be earned by the end of week 4, then ES is week 4, AT is week 5, **SV(t) = −1 week**, **SPI(t) = 0.80**, and a 10-week plan is projected to take **12.5 weeks**. That is the number a sponsor actually wants.

The Timebars Ltd. Earned Value report shows SV and SPI **and** SV(t), SPI(t) and the projected finish, so you get both the standard measures and a date you can act on.

### The S curve

Plotted over time, PV rises slowly at the start, fastest in the middle and slowly again at the end, which gives the familiar **S curve**. EV and AC are plotted on the same chart at each report date. Reading the gaps between the three lines is the fastest way to understand a project's health:

- **EV below PV**: less work done than planned (behind schedule).
- **AC above EV**: the work done has cost more than planned (over budget).
- **The horizontal gap** between EV and the PV curve is SV(t): how many days behind.

---

## 3. Why Earned Value Is Hard, and What We Did About It

Most organisations that try Earned Value give up on it, and almost always for the same reasons. Each product decision behind the Timebars Ltd. Earned Value report addresses one of them.

| Why EVM usually fails | What the products do instead |
|---|---|
| **The baseline drifts.** People edit the plan and the "baseline" with it, so variances vanish. | The baseline (BL01) is a separate, dated copy of the plan, taken only on request, with who took it and why. Each snapshot freezes the baseline it was measured against, so a later change can never rewrite history. |
| **Progress is subjective.** "90% done" for three months running. | Progress is **calculated**, not typed: from the report date and the resource allocations (Timebars, Costbars) or from the Kanban lane a card sits in (Agilebars). |
| **The data lives in three systems** (schedule, cost, timesheets) and has to be reconciled every month. | Schedule, hours and cost are one record. The scheduling engine calculates hours and cost from the same bars that hold the dates, and rolls them up the hierarchy. |
| **Nobody keeps the history.** The spreadsheet is overwritten each month, so there is no trend. | Every Publish can capture a dated **snapshot**. The history is kept in Timebars Cloud, by Project Number, for as long as you need it, with archive and a recycle bin. |
| **The report is built by hand** the night before the steering committee. | The Earned Value report is generated from the snapshots, on demand, with the S curve, the table, Green / Yellow / Red flags and an Excel download. |
| **Re-baselining destroys the record.** | Re-baselining follows the EV rule: each report date is measured against the baseline in effect on that date. The report shows a ⚑ flag at each change, the old curve dashed in grey, and the BAC step. |
| **The project's finish is ambiguous.** The last task? The contract date? | Each trended Project carries a **Project Finish milestone** in its baseline. Earned Value, Critical Path Analysis and the forecast all use the same finish. |
| **It needs specialists.** | The rules are built in. A project manager who keeps the schedule current and publishes once a period gets Earned Value with no extra work. |

The result is Earned Value that is **fixed** (the rules are the same for every project, every team and every product, and cannot be quietly bent) and **easy** (it falls out of the work the project manager already does).

---

## 4. The Earned Value Pipeline: Plan, Baseline, Status, Publish, Capture, Report

Earned Value in Timebars Ltd. products follows six steps. Steps 1 and 2 happen once per project (and again after an approved change); steps 3 to 6 repeat every reporting period.

```
  ONCE PER PROJECT                     EVERY REPORTING PERIOD (weekly, fortnightly or monthly)
 ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
 │ 1. PLAN      │──▶│ 2. BASELINE  │──▶│ 3. STATUS    │──▶│ 4. PUBLISH   │──▶│ 5. CAPTURE   │──▶│ 6. REPORT    │
 │ WBS, hours,  │   │ Set Baseline │   │ Set the      │   │ to Timebars  │   │ a dated      │   │ Earned Value │
 │ cost, dates, │   │ (BL01) with  │   │ Report Date, │   │ Cloud        │   │ trend        │   │ report,      │
 │ Project No., │   │ a note       │   │ update bars  │   │              │   │ snapshot     │   │ Excel, BI    │
 │ Finish mile- │   │              │   │ or lanes     │   │              │   │              │   │              │
 │ stone        │   │              │   │              │   │              │   │              │   │              │
 └──────────────┘   └──────▲───────┘   └──────────────┘   └──────────────┘   └──────────────┘   └──────┬───────┘
                           │                                                                          │
                           └──────────── approved change request: new baseline (BL01), old kept ◀─────┘
```

| Step | Where | What you do | What the product does for you |
|---|---|---|---|
| **1. Plan** | The app | Build the project: tasks, allocations or sizing, dates, a **Project Number** and a **Project Finish milestone** | Calculates hours and cost, rolls them up to the Project |
| **2. Baseline** | The app | Right-click the Project → **Baseline…** → **Set Baseline**, with a note such as *Approved plan v1* | Copies every bar's dates, hours and cost into BL01, stamped with when, who and why |
| **3. Status** | The app | Set the **Report Date**; move bars that are late or early; move Kanban cards | Recalculates actual hours, actual cost, remaining work and % complete for every bar against the report date |
| **4. Publish** | The app | **Publish** the pubset to Timebars Cloud | Checks the Project Numbers and the Project Finish milestone first; stops with a clear message if anything is missing |
| **5. Capture** | The app, after Publish | Click **Capture** in the popup (optionally add a label such as *March month end*) | Stores a dated snapshot of the Project in the trend store, keyed by your Project Number |
| **6. Report** | Timebars Cloud → Trends | Open **Earned Value** and pick the Project | Builds the S curve, the table, the flags and the forecast from all the snapshots |

The rest of this guide explains each step in detail, then how each product uses it.

---

## 5. The Foundations Shared by All Three Products

### 5.1 One record for schedule, hours and cost

Every item in a Timebars Ltd. plan is a **bar** with dates, hours (work) and cost, forecast and actual, on one record. There is no separate cost ledger to reconcile with the schedule. Bars sit in a hierarchy:

| Level | Timebars and Costbars | Agilebars |
|---|---|---|
| L1 | Portfolio or Program | – |
| L2 | **Project** (the unit Earned Value is reported on) | **Project** (a sprint backlog or release) |
| L3 | Sub-Project (a phase, deliverable or control account) | – |
| L4 | Task, Milestone | Task (story, work item) |
| L5 | Allocation (one resource on one task) | – |

The **rollup engine** sums forecast hours, actual hours, remaining hours, forecast cost, actual cost and remaining cost from the bottom up, so the Project always holds the totals of everything beneath it. Its **% complete** is derived from those totals (actual hours ÷ forecast hours, or cost when there are no hours). See [Data Model and Scheduling Engine Guide](Common_03_Data_Model_and_Scheduling_Engine_Guide.md#5-rollup-rules--field-aggregation).

### 5.2 The report date

Everything in Earned Value is measured "as of" a date. In the app this is the **Report Date** (status date), set on the canvas toolbar. Changing it re-evaluates every bar against the new date:

| Bar position | Scenario | What the engine sets |
|---|---|---|
| Starts after the report date | **Not started** | 0% complete, no actual dates, all work remaining |
| Straddles the report date | **In progress** | Actual start set; actual hours and cost for the days elapsed; % complete = actual ÷ forecast |
| Finishes before the report date | **Complete** | Actual start and finish set; 100% complete; no work remaining |

This is what makes progress objective: the same bar on the same date always gives the same answer, whoever looks at it. The project manager's job is to make the bars tell the truth (move a late task's finish out, close a task that finished early), and the numbers follow.

### 5.3 Baselines: BL01 and its history

A **baseline** is a frozen copy of the plan that progress is measured against. In Timebars Ltd. products:

- **BL01** is the baseline in effect. Every report, every health rule and the Earned Value report read BL01.
- Each time you **Set Baseline** with **Replace** ticked, the old BL01 moves to **BL02** (then BL03, BL04), so the last three earlier baselines are kept.
- Every baseline is stamped with **when** it was taken, **by whom**, **how** (by hand or by AI Do) and a **note** (for example *CR-14 approved*). Write the reason in the note: it appears on the Earned Value report.
- **Make active** swaps an earlier baseline back into BL01, if a change is reversed.
- Bars added after a baseline was taken have no baseline until you baseline them (untick **Replace** to baseline only the new bars). That is the Earned Value rule: new scope enters the baseline only through a deliberate change.

See [Data Model and Scheduling Engine Guide – Baselines](Common_03_Data_Model_and_Scheduling_Engine_Guide.md#12-baselines).

### 5.4 The Project Number: the key to a project's history

A project's Earned Value history follows its **Project Number** (the number your project office gives it, for example *PNX001*), not the file or pubset it is published through. Names and pubsets change; the Project Number does not.

- Every trended Project needs its own number. Publish stops if one is missing or two Projects share one.
- Once a pubset is trended, its Project Numbers are **locked** (read-only), so the history cannot be broken by accident. An Administrator can unlock one to correct a mistake.
- Your company is told apart from every other one behind the scenes (by its Customer ID). Nobody ever sees another organisation's data.

### 5.5 The Project Finish milestone

Every trended Project needs a **Project Finish milestone**: a milestone whose name contains *Project* or *Contract* and *Finish* (for example *Project Finish* or *Contract Finish*), placed on the last date of the project and **included in the baseline**.

It gives every report one unambiguous answer to "when is this project due?":

- The **Earned Value** report plans to its baseline date (where PV reaches BAC) and shows its current date as the forecast finish.
- **Critical Path Analysis** measures float against it and walks the longest path back from it.
- **AI Do** warns when a change pushes work past it.

Publish stops if a trended Project has no such milestone, or if it is not in the baseline. The milestone is not locked: move it as the plan changes, and re-baseline it through your change process.

### 5.6 Trend snapshots

When a pubset has the **Trend** box ticked (Publishing page → Pubsets tab), every ordinary Publish offers to **capture a snapshot**: a dated copy of each Project's bars, totals, baselines, metadata and health indicators, taken against the report date. The rules that protect the history:

- **One snapshot per report date.** Capturing again on the same date replaces the earlier one, unless it has a label (labelled snapshots, such as *Month end March*, are always kept).
- **The report date only moves forward.** A capture whose report date is earlier than the Project's latest snapshot is refused, because it would break the trend line.
- **Re-Publish and Bulk Update never capture.** Only a deliberate Publish does.
- **Risks, issues and change requests** are left out of the bar rows, so they never distort hours or cost.
- **Archive, Delete and the Recycle bin.** A wrong snapshot can be archived or deleted (restorable for 7 days) by the person who captured it, the pubset owner or a company Administrator. The confirm dialog warns when you are about to take a point out of the middle of a running project's history.
- **Nothing leaves your app except the pubset ID, report date, label and a choice of detail.** Timebars Cloud reads the published data itself.

Every snapshot can also be downloaded as one Excel workbook (Bar history, Project history, Metadata, Snapshots) with key columns ready for pivot tables, Power BI or any data warehouse. See [Cloud Publishing Guide – Project Trends](Common_07_Cloud_Publishing_Guide.md#14-project-trends).

### 5.7 Health indicators that already speak Earned Value

Before you ever open the Earned Value report, the app's **Status and Health Automation** uses the same ideas on every bar:

- **Sch Status** compares forecast finish against baseline finish, with tolerances that scale with the length of the work (Early, On schedule, Slipping, Late).
- **Cost Hours** health combines the variance from baseline with **CPI**: Green at 0.95 and above, Yellow at 0.85, Red below. It refuses to show Green when there is no baseline or budget, and it does not raise a variance-driven Red before 15% complete, when a forecast change is an estimate revision rather than an overspend.
- **Overall** health is the summary of six indicators, rolled up from Projects into Portfolios.

All thresholds can be tuned per installation. See [Data Model and Scheduling Engine Guide – Status and Health Automation](Common_03_Data_Model_and_Scheduling_Engine_Guide.md#11-status-and-health-automation).

---

## 6. The Earned Value Report

**Timebars Cloud → Trends → Earned Value.** Pick a Project by its Project Number, and switch between **Hours** and **Cost** if your product offers both.

![The Earned Value report: summary, flags, S curve with an earlier baseline, baseline history and the table (example data)](/images/help/earned-value-report.png)

### 6.1 What is on the page

| Part | What it shows |
|---|---|
| **Summary line** | In plain words: days behind or ahead, the projected finish against the baseline finish, the budget forecast, and any re-baselining. For example: *5 work days behind (SPI(t) 0.77). Projected finish 26-Feb-2026 against baseline 13-Feb-2026. Forecast hours 6% over budget. Re-baselined 1 time (latest 28-Jan-2026): BAC +120 h, finish +10 work days.* |
| **Flags** | SPI, SPI(t) and CPI in **Green** (0.95 and over), **Yellow** (0.90 to 0.95) or **Red** (under 0.90) |
| **Key figures** | BAC, EV / PV, schedule variance (in hours or cost and in work days), EAC, baseline finish, projected finish (Earned Schedule), the app's forecast finish, % planned against % earned |
| **S curve** | PV (solid blue), EV (green) and AC (orange) at each report date, BAC as a dashed step line, and vertical lines for the Report Date, the baseline finish, the app's forecast finish and the projected finish. Earlier baselines are drawn as dashed grey curves up to the day they were replaced, with an orange **⚑ Re-baselined** flag |
| **Baseline history** | Every baseline the Project has had: when it was set, by whom, the note, its finish and its BAC |
| **Table** | One row per report date: baseline set date, BAC and BAC change, PV, EV, AC, SV, SPI, CV, CPI, ES date, SV(t), SPI(t), projected finish, app forecast finish, baseline finish and finish change, EAC, VAC, TCPI, % planned and % earned |
| **Download Excel** | The same table, coloured the same way, with a Baselines sheet and an About sheet explaining every column |

### 6.2 How each figure is made

| Figure | Source |
|---|---|
| **BAC** | The Project's own baseline hours or cost (BL01 at the time of each snapshot) |
| **EV** | BAC × the Project's % complete |
| **AC** | The Project's actual hours or actual cost, as rolled up in the app |
| **PV** | The PV curve at the report date, counted the same way the scheduling engine counts progress: a bar that crosses the report date has done that day; a bar that starts on the report date has not started yet. A project updated exactly to plan therefore shows PV = EV. |
| **The PV curve** | The baselines of the lowest bars below the Project (usually Tasks), each spread evenly over its own baseline work days and added up, then scaled to run from the Project's baseline start to its baseline finish and end exactly at BAC. If no bar below the Project has a baseline, the curve is a straight line. |
| **ES, SV(t), SPI(t), projected finish** | Earned Schedule, found to the day on the PV curve; work days are Monday to Friday |
| **EAC, VAC, TCPI** | BAC ÷ CPI; BAC − EAC; (BAC − EV) ÷ (BAC − AC) |

The figures come from the Project as the app rolls it up, so the report agrees with what the project manager sees in the plan. The bars below only give the curve its shape: a project that plans most of its work early has a curve that rises early.

### 6.3 How to read it

1. **Start with the summary.** It tells you how many days behind or ahead, when the project will finish at its current pace, and the budget forecast.
2. **Look at the flags.** Green is fine, Yellow means watch, Red means act.
3. **Compare EV with PV.** EV below the curve means less done than planned. The horizontal gap, in days, is SV(t).
4. **Compare AC with EV.** AC above EV means the work done has taken (or cost) more than its baseline.
5. **Compare the projected finish with the app forecast finish.** The projected finish comes from the pace achieved so far; the app forecast comes from the schedule as planned. A large gap means the plan assumes the team will suddenly speed up. Ask why.
6. **Look for ⚑ flags.** A step in BAC with a flag is an approved baseline change. A jump in SPI or CPI at a flag comes from the new plan, not a sudden recovery: compare the projected finish and EAC before and after to see the real change.
7. **Read the trend, not one point.** Three falling SPI values in a row matter more than one low value.

### 6.4 Who sees what

| Role | Projects in the report |
|---|---|
| **Administrator** or **Project Manager** | Every Project of your company |
| Any other user | Projects in pubsets they own |
| Timebars Ltd. support staff | One company at a time, for support only |

The rule is checked on the server on every request. No report, download or chart ever mixes organisations.

### 6.5 Which product you see

Your licence decides the default view:

| Licence | Opens in | Switch |
|---|---|---|
| **Timebars** | Hours | Cost |
| **Costbars** | Cost | Hours |
| **Agilebars** | Hours | none (sprint work is sized in hours) |

---

## 7. Agilebars: Earned Value in Sprints

Agile teams often hear that Earned Value is "not agile". In practice the opposite is true: a sprint has a fixed scope (the sprint backlog), a fixed duration and a clear definition of done, which is exactly what Earned Value needs. Agilebars makes it automatic.

### 7.1 How progress is earned: the Kanban lanes

In Agilebars, nobody types a percent complete. A card earns progress by moving across the board:

| Lane | Progress earned | Automatic action |
|---|---|---|
| **Backlog** | 0% | none |
| **Will Do** (committed to the sprint) | 0% | none |
| **Doing** | 25% | actual start date set |
| **Finalizing** (test, review, approval) | 75% | – |
| **Done** | 100% | actual finish date set |

In Earned Value terms this is the **weighted milestone** technique, one of the most objective ways of measuring progress: each lane is a milestone with a fixed weight, and the only question at stand-up is "which lane is it in?". The card's sizing (its hours) times the lane's weight gives its earned hours; the rollup adds them up to the Project.

On the timescale view, Agilebars uses the same report-date rules as the other products, so a card's bar and its lane always agree: 100% on the timescale is Done on the board, and a card dropped in Done is 100% on the timescale.

### 7.2 Setting up a sprint (or release) for Earned Value

Agilebars has two levels: the **Project** (green bar, L2) and its **Tasks** (blue bars, L4). Earned Value is reported per Project, so decide what a Project means for you:

| Pattern | Project (L2) holds | Earned Value shows | Best for |
|---|---|---|---|
| **One Project per sprint** | One sprint backlog | Progress within the sprint, captured daily or every few days | Teams that want a sprint-level S curve alongside the burndown |
| **One Project per release or epic** | All the stories of a release, scheduled across several sprints | Progress of the release across sprints, captured at the end of each sprint | Product owners and sponsors who need a release forecast |

For either pattern:

1. **Size every Task** in hours. The sum is the Project's BAC.
2. **Schedule the Tasks** on the timescale across the sprint (or the sprints of the release), so the baseline has a shape.
3. Add a **Project Finish** milestone on the last day of the sprint or release, and give the Project a **Project Number** (for example *REL-2026-04*).
4. **Set Baseline** when the sprint is committed (sprint planning) or the release plan is agreed.
5. At each capture point: move the cards, set the **Report Date** to the day, **Publish** and **Capture**.

### 7.3 Burndown and Earned Value together

Agilebars already has a **Burndown chart** for each sprint. The two views answer different questions and work best together:

| | Burndown chart | Earned Value report |
|---|---|---|
| Shows | Work remaining, day by day | Planned, earned and actual work, report date by report date |
| Answers | Will we finish the sprint's scope? | Are we on plan, at what efficiency, and when will we finish? |
| Lives | In the app, per sprint | In Timebars Cloud, per Project Number, kept across sprints |
| Scope changes | Revised Baseline Plans 1 to 3 on the burndown page | BL01 history with ⚑ flags |
| Audience | The team, daily | Product owner, PMO and sponsors, each sprint or month |

### 7.4 Reading Earned Value in an agile context

- **SPI below 1 mid-sprint** usually means cards are sitting in Will Do or Doing longer than planned. Look at the lanes, not the people.
- **SPI(t) and the projected finish** for a release are a velocity-based forecast stated as a date, which is what sponsors ask for.
- **CPI** in Agilebars compares the earned hours with the hours recorded as spent. Because actual hours follow the lanes, CPI stays close to 1.0 unless a card's sizing is changed after the baseline. Re-sizing a card upward lowers its % complete and so its EV: Earned Value tells you honestly that the work was bigger than planned.
- **New stories added mid-sprint** have no baseline and are listed under the report's table. Bring them in with an agreed re-baseline (section 13), so the change is visible.

See [Agilebars User Guide](Agilebars_User_Guide.md) for the board, the lanes and the burndown chart.

---

## 8. Timebars: Earned Value in Traditional Project Management

Timebars is built for schedule-driven projects with named resources: engineering, construction, IT delivery, professional services, regulated projects. Earned Value falls out of the resource plan.

### 8.1 Building a plan that Earned Value can measure

| EVM concept | In Timebars |
|---|---|
| **Work Breakdown Structure (WBS)** | The bar hierarchy: Portfolio → Project → Sub-Project → Task → Allocation. **Print WBS** (Report Menu → Other) prints it with numbers, names and descriptions |
| **Control account** | An **L3 Sub-Project** (a phase or deliverable) with an **owner** responsible for its scope, schedule and budget |
| **Work package** | An **L4 Task** with its own dates, hours and cost |
| **Planning package** (later work not yet planned in detail) | A childless L3 or L4 bar with its hours and cost entered by hand. When you plan it in detail, add Tasks or Allocations beneath it: the rollup then takes over with no clean-up needed |
| **Resource-loaded schedule** | **L5 Allocations**: one resource on one task, hours = % allocated × work-day hours × duration, cost = hours × pay rate from the Resource Pool |
| **Schedule logic** | Predecessors (finish-to-start) and date constraints between Tasks and between Projects |
| **Critical path** | **Critical Path Analysis** (Report Menu → Project): float, longest path, negative float, measured against the Project Finish milestone |
| **Milestones** | Milestones carry no cost and are 0% or 100%, the standard 0/100 technique |

### 8.2 Earned value techniques in Timebars

| Bar | How % complete is set | EVM technique |
|---|---|---|
| **Allocation (L5)** | By the scheduling engine, from where the report date falls on the bar | Percent complete by elapsed duration, with the project manager correcting the forecast by moving the bar |
| **Task without allocations** | Hours and cost entered by hand in the Cost & Schedule popup; % complete derived from actual ÷ forecast hours, or typed when there are none | Percent complete, entered by the work package owner |
| **Milestone** | 0% before, 100% after its date | 0/100 |
| **Parents (Sub-Project, Project, Portfolio)** | Derived from the rolled-up totals | Roll-up |

### 8.3 Keeping the numbers honest

The engine's calculation assumes a bar is progressing as it is drawn. The project manager keeps that true at each status update:

- **A task is running late.** Drag its finish to the new forecast date. Its actual hours and cost so far are kept; the remaining work is re-spread over the new remaining duration; % complete drops; EV drops; SPI shows it.
- **A task is late to start.** Move the whole bar to its new start. It stays at 0%, and PV keeps rising on the baseline, so SPI falls.
- **More effort is needed than planned.** Edit the hours to go on the allocation (the Hours Calculator popup). The engine locks the remaining hours and re-forecasts the total; CPI and EAC show the overrun.
- **A task finished early.** Move its finish behind the report date: it becomes 100% complete.
- **Everything else.** Change the Report Date and every bar is re-evaluated in one sweep.

**AI Do** can do these updates from plain words (*"Design is 3 days late"*, *"the vendor task is blocked"*, *"close out phase 1"*), always through the same scheduling engine, with an Undo. See [AI Guide](Common_14_AI_Guide.md#part-1-ai-do).

### 8.4 Actual cost: calculated, or booked

By default, actual hours and actual cost are **calculated** by the scheduling engine from the report date and the resource rates. This is a deliberate choice for organisations without timesheets: it gives a consistent AC for every project with no extra data entry. CPI then compares the **forecast** with the **baseline**: it shows an expected overrun or underrun, which is exactly the early warning most project offices want.

If you need AC **booked** from timesheets or an accounting system, keep cost and hours on Tasks without allocations and enter (or import through spreadsheet sync) the actual hours and actual cost each period. The rollup, the health rules and the Earned Value report then use your booked figures.

### 8.5 Reports that support the Earned Value cycle

| Report | Use in the cycle |
|---|---|
| **General Tabular View**, column set Variance Columns Standard (Report Menu → Project) | Forecast against baseline per bar, with the health and status at baseline time and the baseline note |
| **Critical Path Analysis** | Is the slip on the critical path? Float against the Project Finish milestone |
| **Weekly Status** | Drafts the executive summary and status summary from the data |
| **General Tabular View**, Quick finds for overdue bars and coming milestones | What is late now and what is due next |
| **Resource Usage** and the Supply and Demand grids | Whether the plan to recover is resourced |
| **Earned Value** (Timebars Cloud) | The trend: S curve, indices, Earned Schedule forecast |

### 8.6 Sprints inside a traditional project

Timebars Tier 2 and Tier 3 licences can run sprints too: each **L3 Sub-Project** is a sprint, with its own **Burndown** chart (from the Cost Schedule popup), while the **L2 Project** carries the Earned Value across all sprints. This hybrid suits organisations moving from waterfall to agile without losing their reporting. See [Timebars User Guide](Timebars_User_Guide.md#running-sprints-with-the-burndown-chart).

---

## 9. Costbars: Earned Value in Project Portfolio Management

Costbars is for the portfolio: deciding which projects to start, continue or stop, and keeping the portfolio balanced. It uses the same scheduling engine and Earned Value report as Timebars, read in **cost** first, and connects Earned Value to portfolio governance.

### 9.1 Earned Value in the portfolio lifecycle

```
 PROPOSAL ──▶ SELECTION ──▶ BASELINE ──▶ EXECUTION (EV every period) ──▶ PORTFOLIO REVIEW ──▶ CONTINUE / CHANGE / STOP
 business     Prioritize,   approved      Earned Value report,            Portfolio Detail,     change request, re-baseline,
 case         Score,        budget        health indicators, alerts       Balanced Scorecard    or terminate
              Select        becomes BAC
```

| PPM stage | Costbars feature | Earned Value link |
|---|---|---|
| **Proposal** | Business case, Project Charter, assessment | The estimate becomes the plan's hours and cost |
| **Selection** | Five-step PPM: Prioritize (SV score), Score (AE score), Level resources, Select (bubble chart), Balance | The approved plan is baselined: its baseline cost is the BAC every report measures against |
| **Execution** | Status updates, publishing, trend capture | Earned Value per project each period |
| **Monitoring** | Health indicators (Cost Hours uses CPI), Project Alerts by text, email or push | A project whose indices turn Red is flagged without anyone opening a report |
| **Portfolio review** | Portfolio Detail Report, Portfolio Status and Balancing, Balanced Scorecard | In-flight projects judged on measured performance, not optimism |
| **Decision** | Change requests, re-baseline, or stop | Re-baselining is visible on the EV chart; a stopped project keeps its history |

### 9.2 Cost-first Earned Value

In Costbars the report opens in **Cost**. BAC is the project's baseline cost, EV is the budgeted cost of the work done, AC is actual cost, and EAC is the forecast final cost: the language of finance and steering committees. The **Hours** switch shows the same project in effort, which helps when cost is driven by a few expensive resources.

### 9.3 Earned Value across a portfolio

The Earned Value report measures one Project at a time, which is where Earned Value is valid: indices of different projects cannot simply be averaged. For the portfolio view, Costbars offers:

- **Health indicators rolled up to Portfolios.** Each Portfolio takes the worst reading of its in-progress Projects, so a Red CPI in one project is visible at the top.
- **The Excel trend download.** The **Project history** sheet has one row per Project per report date, with BAC, actual and forecast cost and hours, % complete, finish and baseline finish, the Project Finish milestone and its slip, and your project fields (project manager, sponsor, scoring). Build a portfolio EV pivot or a Power BI page from it: sum PV, EV and AC across projects to get a portfolio-level SPI and CPI weighted by budget.
- **Project Alerts.** Alert sponsors and the PMO by text, email or Pushover when a project crosses your thresholds, including straight after a Publish (Auto Alert).

### 9.4 Feeding Earned Value back into portfolio decisions

The Costbars **Ability to Execute (AE)** score reads the project's health indicators, costs and hours. Because the Cost Hours health already uses CPI, a project that is consistently under-performing scores lower and drifts towards the **Review** or **Consider terminating** band of the bubble chart. Earned Value is therefore not just a report: it moves projects in the portfolio decision.

At each portfolio review, a simple rule set works well:

| Measure (latest report date) | Suggested portfolio action |
|---|---|
| SPI(t) and CPI both 0.95 or above | Continue |
| Either between 0.90 and 0.95, or falling three periods in a row | Review: ask for a recovery plan |
| Either below 0.90 | Escalate: recovery plan, change request, or re-scope |
| TCPI above 1.10 | The remaining work must be done far more efficiently than so far: test whether that is realistic, or approve a new EAC |
| Projected finish beyond a hard business date | Decide now: add resources, cut scope, or accept the date |

See [Costbars User Guide](Costbars_User_Guide.md) for the five-step PPM process and the Balanced Scorecard.

---

## 10. Choosing Your Level of Rigour

The US Department of Defense Earned Value Management Implementation Guide (EVMIG) treats EVM as a **risk-based, cost-benefit decision**: apply it where the work is measurable, schedulable and risky enough to justify it, and tailor the reporting to the risk. That is good advice for any organisation. Three tiers cover most needs:

| | **Tier A – Light** | **Tier B – Standard** | **Tier C – Rigorous** |
|---|---|---|---|
| Typical project | Internal, short, low risk; agile teams | Client projects, mid-size budgets, fixed-price delivery | Large or contractual projects where the client asks for EVM reporting |
| Planning level | Tasks with hours | Sub-Projects as control accounts with owners; resource allocations | As B, with planning packages for later phases and rolling-wave detail |
| Baseline | One BL01 at the start | BL01 with a note; re-baseline only through an approved change request | As B, plus a baseline review before the first report (see section 11) |
| Reporting period | Each sprint, or monthly | Fortnightly or monthly | Monthly, with labelled month-end snapshots |
| Actual cost | Calculated by the engine | Calculated, or booked at Task level | Booked from timesheets or accounting at Task level |
| Variance narrative | Summary line | Executive and status summaries (Weekly Status) for Yellow and Red | Written explanation, impact and corrective action for every Red, tracked as Issues |
| Forecast | Projected finish (Earned Schedule) | Projected finish, EAC, TCPI | As B, with the EAC challenged at each review |
| Products | Agilebars, Timebars | Timebars, Costbars | Timebars, Costbars |

Start lighter than you think you need. Habits matter more than precision: an organisation that publishes and captures every period for a year learns more than one that designs a perfect system and never runs it.

---

## 11. Rolling It Out: a Step-by-Step Plan

### Step 1: Decide the rules (PMO, one meeting)

- [ ] Choose a tier for each project (section 10), and write down why.
- [ ] Agree the **reporting period** and the day of the week or month for status.
- [ ] Agree the **Project Number** format (for example *PNX001*, *REL-2026-04*).
- [ ] Agree the **thresholds**: the default Green 0.95 / Yellow 0.90 / Red is a good start. Health automation thresholds can be tuned per installation.
- [ ] Agree who may **approve a re-baseline**, and that the reason always goes in the baseline note.

### Step 2: Switch it on (administrator, once)

- [ ] Turn on **Project Trends** for the installation (see the [Administrators Guide](Administrators_Guide.md)).
- [ ] Give the PMO and project managers the **Project Manager** or **Administrator** role so they see every Project of the company.
- [ ] Optionally set up **Project Alerts** for sponsors and the PMO.

### Step 3: Prepare each project (project manager)

- [ ] Give the Project a **Project Number**.
- [ ] Check the WBS: every piece of work sits under the Project; Sub-Projects have owners.
- [ ] Load hours and cost (allocations, or Task-level hours and cost).
- [ ] Add predecessors for the main logic; run **Critical Path Analysis** and fix negative float.
- [ ] Add the **Project Finish** milestone on the last date.
- [ ] **Set Baseline** with a note such as *Approved plan v1*.
- [ ] Tick **Trend** on the pubset (Publishing page → Pubsets tab).

### Step 4: Review the baseline (Tier C, recommended for B)

Before the first report, hold a short **baseline review** with the project manager, the control account owners and the sponsor. The EVMIG calls this an Integrated Baseline Review: it is not an audit but a conversation about whether the plan is realistic. Ask:

- Is all the agreed scope in the plan, and nothing else?
- Are the dates achievable with the resources allocated (Supply and Demand grids)?
- Is the critical path credible, and does it end at the Project Finish milestone?
- Do we understand the main risks (log them as Risks)?

### Step 5: Run the first cycle

- [ ] Status, publish, capture (section 12).
- [ ] Open the Earned Value report together and read it with the team.

### Step 6: Review after three cycles

- [ ] Are the numbers believable? If not, look at how bars are being updated.
- [ ] Are the thresholds giving useful signals, or too many Reds?
- [ ] Is the reporting period right?

---

## 12. The Monthly (or Weekly) Reporting Cycle

The whole cycle takes a project manager minutes, not days.

| # | Who | Step | Where |
|---|---|---|---|
| 1 | Project manager | Set the **Report Date** to the status date | App, canvas toolbar |
| 2 | Project manager, with task owners | Update the bars: move late finishes out, close completed work, move Kanban cards, adjust hours to go. Or tell **AI Do** what happened | App |
| 3 | Project manager | **Recalculate All**, update the health indicators, and check **Critical Path Analysis** | App |
| 4 | Project manager | Review the health indicators and write the executive and status summaries (the **Weekly Status** report drafts them) | App |
| 5 | Project manager | **Publish**, then **Capture**. Add a label for month-end or milestone snapshots | App |
| 6 | Project manager, PMO | Open the **Earned Value** report: summary, flags, curve, table | Timebars Cloud → Trends |
| 7 | Project manager | For each Yellow or Red: cause, impact, corrective action. Log significant ones as **Issues**, and raise a **Change Request** where scope, budget or the finish must change | App, Risks / Issues / CRs |
| 8 | PMO, sponsors | Portfolio view: health roll-up, Excel trend pivot, Project Alerts | Timebars Cloud, Costbars |

**Variance explanations.** For every significant variance, record four things: what the variance is and why it happened; its effect on later work and the finish; the corrective action and who owns it; and the effect on the EAC and the projected finish. Holding these as Issues, linked to the Project, keeps them in the same record as the plan and in the trend snapshots.

---

## 13. Handling Change: Re-baselining the Right Way

The baseline is only useful if it changes **only** through a controlled process. The Earned Value standards (ANSI/PMI 19-006, EIA-748) set three rules, and the products follow all of them:

1. **Budget moves with scope.** You do not move budget without moving the work it pays for.
2. **The past is not rewritten.** Each report date stays measured against the baseline that was in effect on that date.
3. **Every change is documented**: what changed, why, who approved it, when.

### The process in Timebars Ltd. products

1. **Raise a Change Request** (Risks, Issues & Change Requests page): description, schedule, budget, scope and resource impact, cost-benefit, options.
2. **Decide it**: the CR moves through *Awaiting Approval* to *Approved* or *Rejected*, with the decision rationale in its notes.
3. **If approved, update the plan**: add, remove or change the Tasks and Allocations, and move the **Project Finish** milestone if the date changes.
4. **Re-baseline**: right-click the Project → **Baseline…**, type the note (for example *CR-14 approved: mobile app scope added*) and **Set Baseline** with **Replace** ticked. The old BL01 is kept as BL02.
5. **Publish and capture** at the next report date.

### What the Earned Value report then shows

- **BAC steps** at the change, up or down, and the summary line says by how much.
- The old plan's PV curve stays on the chart, **dashed and grey**, up to the day it was replaced; the new plan is solid.
- An orange **⚑ Re-baselined** flag marks the day, with the note, who set it, and BAC and finish before and after.
- Earlier report dates keep their old BAC, PV and finish. A sudden improvement in SPI at the flag comes from the new plan, not a recovery; compare the projected finish and EAC before and after to see the real effect.

### Things to avoid

- **Re-baselining to make a Red go away.** The ⚑ flag and the baseline history make it visible, and a pattern of frequent re-baselines is a warning sign in itself.
- **Re-baselining without a note.** The note is what a reviewer reads six months later.
- **Using underspend to fund new work.** If part of the project comes in under budget, that saving stays with its work; new scope is a new change request.
- **Taking snapshots out of a running project.** Archive or delete only a snapshot that is wrong. Each one is a point on the curve.

---

## 14. How the Products Line Up with the EIA-748 Guidelines

EIA-748 sets 32 guidelines for an Earned Value Management System, in five groups. The table below is an honest map of how Agilebars, Timebars and Costbars, with Timebars Cloud, support each one, for organisations that want to follow the standard's intent without a formal validation.

**Key:** ● built in · ◐ supported with a practice described in this guide · ○ outside the products: covered by your own process or system

### Organisation

| # | Guideline | | How |
|---|---|---|---|
| 1 | Define the authorised work (WBS) | ● | Bar hierarchy, Print WBS, descriptions on each bar |
| 2 | Identify the organisation structure (OBS) | ◐ | Owner, project manager and sponsor fields, and the Resource Pool's roles; there is no separate OBS tree |
| 3 | Integrate the management subsystems with the WBS and OBS | ● | Schedule, hours, cost, baseline, risks and issues are one data model |
| 4 | Identify who controls overhead | ○ | Indirect costs are outside the products |
| 5 | Integrate WBS and OBS into control accounts | ◐ | L3 Sub-Projects with an owner act as control accounts |

### Planning, scheduling and budgeting

| # | Guideline | | How |
|---|---|---|---|
| 6 | Schedule the work in sequence | ● | Predecessors, constraints, Critical Path Analysis |
| 7 | Identify interim measures of progress | ● | Milestones, Kanban lanes, the Project Finish milestone |
| 8 | Establish a time-phased budget baseline | ● | BL01, with hours and cost per bar spread over its work days (the PV curve) |
| 9 | Identify significant cost elements | ◐ | Labour cost from resource rates; other costs can be held on their own Tasks |
| 10 | Identify discrete work packages | ● | Tasks with dates, hours and cost |
| 11 | Work packages and planning packages add up to the control account | ● | The rollup engine guarantees it |
| 12 | Identify and control level-of-effort work | ◐ | Name or tag LOE Tasks (for example *Project management*) so they can be filtered |
| 13 | Establish overhead budgets | ○ | Outside the products |
| 14 | Identify management reserve and undistributed budget | ◐ | Hold reserve as a separate, unbaselined budget figure or a reserve Task; there is no reserve ledger |
| 15 | Reconcile the target cost with the internal budgets | ◐ | Budget Cost against baseline cost on the Project; Cost Hours health compares them |

### Accounting considerations

| # | Guideline | | How |
|---|---|---|---|
| 16 | Record direct costs from the accounting system | ◐ | Actuals are calculated by default; booked actuals can be entered or imported at Task level (section 8.4) |
| 17 | Summarise direct costs by WBS | ● | Rollup |
| 18 | Summarise direct costs by OBS | ◐ | Excel trend download by owner or role |
| 19 | Record indirect costs | ○ | Outside the products |
| 20 | Identify unit or lot costs | ○ | Outside the products |
| 21 | Track material costs | ◐ | Material can be held as cost-only Tasks |

### Analysis and management reports

| # | Guideline | | How |
|---|---|---|---|
| 22 | Calculate schedule and cost variances each period | ● | Earned Value report: SV, CV, SPI, CPI, SV(t), SPI(t) per report date |
| 23 | Explain significant variances | ◐ | Status and executive summaries, Issues, Weekly Status |
| 24 | Identify indirect cost variances | ○ | Outside the products |
| 25 | Summarise the data for management | ● | Health roll-up to Portfolios, Portfolio Detail Report, Excel trend workbook |
| 26 | Act on the analysis | ◐ | Issues, Change Requests, Project Alerts, AI Do |
| 27 | Revise the EAC from performance | ● | EAC, VAC, TCPI and the Earned Schedule projected finish each period |

### Revisions and data maintenance

| # | Guideline | | How |
|---|---|---|---|
| 28 | Incorporate authorised changes promptly | ● | Change Requests and Set Baseline with a note |
| 29 | Reconcile current budgets to prior budgets | ● | Baseline history (BL01 to BL04), BAC change per report date |
| 30 | Control retroactive changes | ● | Snapshots are frozen; report dates only move forward; past points are never recalculated |
| 31 | Prevent unauthorised budget changes | ◐ | Locked Project Numbers, role-based access in Timebars Cloud; agree who may re-baseline |
| 32 | Document changes to the baseline | ● | Every baseline stamped with when, who, how and why; ⚑ flags on the report |

**In short:** the products cover the planning, measurement, analysis and change-control heart of EVM. Indirect costs, overhead and a full accounting integration are left to your finance systems, which is what most small and mid-size organisations want.

---

## 15. What the Products Do Not Do, and How to Cover It

We would rather you know the limits up front.

| Limit | What to do |
|---|---|
| **Not a validated EVMS.** The products have not been through a formal EVMS compliance review, and are not intended for contracts that require one (for example US DoD cost or incentive contracts of US$20 million and above). | Use them for internal EVM, client reporting that asks for EVM measures, and as the stepping stone to a formal system. |
| **Actual cost is calculated by default**, not booked from timesheets. | Accept it (CPI then signals forecast overruns early), or enter or import booked actuals at Task level (section 8.4). |
| **No indirect cost, overhead or rate accounting.** | Keep these in your finance system. Report direct labour and direct costs in the products. |
| **No management reserve or undistributed budget ledger.** | Hold reserve outside the baseline (for example in Budget Cost or a reserve Task that is not baselined) and draw it down through change requests. |
| **No government report formats** (such as the IPMR or IPMDAR). | Use the Excel trend workbook as the data source for any format you need. |
| **Earned Value is per Project**, not summed across a portfolio on screen. | Use the Project history sheet of the Excel download for budget-weighted portfolio SPI and CPI. |
| **Work days are Monday to Friday** in the Earned Value calculations; holidays are not removed. | For most projects the effect is small. Be aware of it over long holiday periods. |
| **Points only exist where you capture them.** | Capture every period without fail. A missed period is a gap on the curve. |

---

## 16. Frequently Asked Questions

**Do I need all three products?**
No. Each product has the full Earned Value pipeline. Use the one that matches how you work, or mix them: the report reads every product the same way.

**Do I need Timebars Cloud?**
Yes, for the Earned Value report and the trend history. The plan, baselines, health indicators and critical path all work in the app on their own.

**How often should I capture?**
Once per reporting period, on the same day each period. Weekly for short projects and sprints, monthly for long projects. Label the month-end ones.

**What if I forget to publish one period?**
The curve joins the points on either side. You cannot back-date a capture (report dates only move forward), so set a reminder.

**Our team estimates in story points, not hours. Does Earned Value still work?**
Agilebars progress is calculated from each card's sizing value. If your team keeps that value consistent (hours or points), the indices and the projected finish still hold; read the report's "hours" as your unit. Mixing hours and points in one Project does not work.

**Can I measure against the original baseline instead of the current one?**
The report follows the standard: each report date is measured against the baseline in effect then. The original baseline stays visible as a grey curve and in the baseline history, and the Excel download holds every snapshot for your own analysis.

**Why does my SPI jump at a re-baseline?**
Because the plan changed, not the performance. Look at the ⚑ flag, and compare the projected finish and EAC before and after.

**SPI is 1.0 at the end of my late project. Is that right?**
Yes, classic SPI always ends at 1.0. That is why the report also shows SPI(t) and SV(t) from Earned Schedule, which stay honest to the end.

**Who can see my company's Earned Value data?**
Only your company's users, by role. Administrators and Project Managers see every Project of the company; others see their own pubsets. Nothing ever mixes organisations.

**Can I take the data into Power BI or our data warehouse?**
Yes. The Excel trend workbook is built for it: one row per bar or Project per report date, with key columns for joins.

---

## 17. Glossary

| Term | Meaning |
|---|---|
| **AC** (ACWP) | Actual cost (or hours) of the work performed |
| **AT** | Actual time: work days from the baseline start to the report date |
| **BAC** | Budget at completion: the total baseline budget |
| **Baseline (BL01)** | The frozen plan in effect, against which progress is measured. BL02 to BL04 are earlier baselines |
| **Control account** | A management point where scope, schedule and budget meet under one owner. In Timebars and Costbars, typically an L3 Sub-Project |
| **CPI** | Cost performance index, EV ÷ AC |
| **CV** | Cost variance, EV − AC |
| **EAC** | Estimate at completion, BAC ÷ CPI |
| **ES** | Earned schedule: the date by which the plan expected today's EV |
| **ETC** | Estimate to complete, EAC − AC |
| **EV** (BCWP) | Earned value: the budget of the work actually done |
| **EVMS** | Earned Value Management System: the processes and tools an organisation uses for EVM |
| **Pubset** | A published set of project data in Timebars Cloud |
| **PV** (BCWS) | Planned value: the budget of the work scheduled to be done by a date |
| **Project Finish milestone** | The milestone that marks a trended Project's finish, held in its baseline |
| **Project Number** | The PMO's identifier for a Project; the key of its trend history |
| **Report Date** | The status date that every figure is measured as of |
| **Snapshot** | A dated copy of a Project's data, captured after a Publish |
| **SPI** | Schedule performance index, EV ÷ PV |
| **SPI(t)** | Time-based schedule performance index, ES ÷ AT |
| **SV** | Schedule variance, EV − PV |
| **SV(t)** | Time-based schedule variance, ES − AT, in work days |
| **TCPI** | To-complete performance index, (BAC − EV) ÷ (BAC − AC) |
| **VAC** | Variance at completion, BAC − EAC |
| **Work package** | A unit of work with its own dates and budget. Typically an L4 Task |

---

## 18. Further Reading

### Timebars Ltd. guides

- [Cloud Publishing Guide – Project Trends](Common_07_Cloud_Publishing_Guide.md#14-project-trends) and [Earned Value Report](Common_07_Cloud_Publishing_Guide.md#earned-value-report): every screen and rule in detail
- [Data Model and Scheduling Engine Guide](Common_03_Data_Model_and_Scheduling_Engine_Guide.md): the engine, rollups, health automation and baselines
- [Risks, Issues & Change Requests User Guide](Common_05_Risks_Issues_Change_Requests_User_Guide.md): the change process
- [Forms, Reports and Graphs Guide](Common_05_Forms_Reports_And_Graphs_Guide.md): The General Tabular View with the variance columns, and the other reports
- [AI Guide](Common_14_AI_Guide.md#part-1-ai-do): status updates in plain words
- [Agilebars User Guide](Agilebars_User_Guide.md), [Timebars User Guide](Timebars_User_Guide.md), [Costbars User Guide](Costbars_User_Guide.md)

### Standards and references

- ANSI/PMI 19-006-2019, *The Standard for Earned Value Management* (Project Management Institute)
- SAE EIA-748, *Earned Value Management Systems* (revision E)
- ISO 21508, *Earned value management in project and programme management*
- US Department of Defense, *Earned Value Management Implementation Guide* (EVMIG), 2019
- Walt Lipke, *Earned Schedule*, and the PMI papers [The practical calculation of schedule variance in terms of schedule](https://www.pmi.org/learning/library/practical-calculation-schedule-variance-7028) and [Advances in earned schedule and earned value management](https://www.pmi.org/learning/library/advances-earned-schedule-value-management-6217)

---

*Questions about Earned Value with Timebars Ltd. products? [Contact us](https://www.timebars.com/sales/contact-us).*
