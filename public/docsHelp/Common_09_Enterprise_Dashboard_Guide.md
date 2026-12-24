![Timebars Logo](/images/help/logos/timebars-ltd-logo-final.png)
---

# Enterprise Dashboard Guide

The Timebars Enterprise Dashboard provides a consolidated, organisation-wide view of your project portfolio. It draws data from one or more published datasets (pubsets) — from Agilebars, Timebars, or Costbars — that are combined into a **Dashboard Source**: a single, unified snapshot that powers all reports, charts, and visualizations in the enterprise view.

> **Enterprise Dashboard vs. Personal Dashboard**
> The Enterprise Dashboard (`/dashboard`) is designed for teams and organisations that need to combine data across multiple pubsets — for example, rolling up projects from different teams, products, or time periods into one portfolio view. Role-based access control (RBAC) governs who can see which pubsets and sources.
>
> If you work with a single active pubset and want an instant, zero-configuration view of your own data, see the [Personal Dashboard Guide](Common_08_Personal_Dashboard_Guide.md) (`/personaldashboard`).

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Understanding Dashboard Sources](#understanding-dashboard-sources)
3. [Role-Based Access Control (RBAC)](#role-based-access-control-rbac)
4. [Creating and Managing Dashboard Sources](#creating-and-managing-dashboard-sources)
5. [Managing Pubsets](#managing-pubsets)
6. [The Executive Dashboard Home](#the-executive-dashboard-home)
7. [Reports](#reports)
8. [PPM reports](#ppm-reports)
9. [Project reports](#project-reports)
10. [Task reports](#task-reports)
11. [Resource reports](#resource-reports)
12. [Agile reports](#agile-reports)
13. [Facility Schedule (Gantt)](#facility-schedule-gantt)
14. [Preprocessing Resource Data](#preprocessing-resource-data)
15. [Quick Reference](#quick-reference)

---

## Getting Started

To access the Enterprise Dashboard, sign in and navigate to **Dashboard** in the main navigation menu. You will land on the Executive Dashboard home page at `/dashboard`.

If you see a message saying you have no access, contact your **Administrator** to have your role assigned or a pubset shared with you (see [RBAC](#role-based-access-control-rbac) below).

### What you need before using the Enterprise Dashboard

1. A user account with a role of **Administrator**, **Project Manager**, or **Team Member**
2. At least one **pubset** published from Timebars, Agilebars, or Costbars (see the [Cloud Publishing Guide](Common_07_Cloud_Publishing_Guide.md) - Publish reports to the cloud)
3. At least one **Dashboard Source** created from your pubsets (see [Creating and Managing Dashboard Sources](#creating-and-managing-dashboard-sources))
4. For Dashboard Sources, Manage Pubsets and Generate Source: the **Enterprise edition**, a Tier-3 license
   on any of your products. With Tier-2 the dashboard shows your connected pubset, and the sources
   page lets you choose which product's connected pubset when you have more than one. Sources you
   saved earlier are kept and come back when you upgrade.

> **Coming from the Personal Dashboard?** The Enterprise Dashboard requires an extra step — you must create a Dashboard Source before reports will display data. This is because the Enterprise Dashboard lets you combine multiple pubsets, and you choose which combination to activate. The [Personal Dashboard](Common_08_Personal_Dashboard_Guide.md) skips this step by automatically connecting to your single active pubset.

---

## Understanding Dashboard Sources

A **Dashboard Source** is the data backbone of the Enterprise Dashboard. It is a consolidated snapshot built from one or more pubsets and stored in the system. All reports, charts, and visualizations draw from the currently active source.

### Key facts

- Each source has a **name**, creation date, and an `isActive` flag
- Only **one source can be active at a time** for your organisation
- Sources are created by selecting pubsets at `/dashboard/pubsets`
- You can switch the active source at `/dashboard/sources`
- Sources are **snapshots** — they do not update automatically; create a new source each time your data changes

### How this differs from the Personal Dashboard

| | Personal Dashboard | Enterprise Dashboard |
|---|---|---|
| **Data source** | Your single Active pubset (auto-connected) | One or more pubsets combined into a Dashboard Source |
| **Source creation** | None required | Must create a Dashboard Source |
| **Pubset selection** | Automatic (flagged as Active in client) | Manual — choose which pubsets to combine |
| **Multi-pubset support** | No | Yes |
| **Access control** | Per-user | RBAC (Admin, PM, Team Member) |

### Source naming convention

When a source is generated, the system proposes a name in this format:

```
{Product} — {PubsetNames} [{IDs}] — MMM DD, YYYY HH:MM
```

Example:
```
Timebars — Q1 Portfolio, Infrastructure Refresh [12-14] — Apr 06, 2026 09:30
```

Edit this name before saving to choose something meaningful that lets you identify snapshots later.

---

## Role-Based Access Control (RBAC)

The Enterprise Dashboard uses RBAC to control which pubsets and dashboard sources each user can see.

### Roles

| Role | What they can see |
|------|-------------------|
| **Administrator** | All pubsets and sources in the organisation |
| **Project Manager** | Their own pubsets + any pubsets where they have been granted PM access |
| **Team Member** | Their own pubsets + any pubsets where they have been granted TM access |
| *(No role)* | No access to the Enterprise Dashboard |

### How access is granted

- **Ownership**: If you created (own) a pubset, you always have access to it
- **Admin grant**: An Administrator can see all org pubsets by default
- **Explicit grant**: In Timebars/Agilebars/Costbars, the pubset owner can add a user's email to the `grant_pm_access_to` or `grant_tm_access_to` fields when publishing

### Changing a user's role

Roles are managed in **Strapi** (the backend CMS) by an Administrator:

1. Log in to the Strapi admin panel
2. Navigate to **Content Manager → Users**
3. Find the user and edit their `primary_role` field
4. Set to `Administrator`, `Project Manager`, or `Team Member`
5. Save — the change takes effect on the user's next page load

---

## Creating and Managing Dashboard Sources

### Step 1 — Publish your data

Before creating a dashboard source, project data must be **published as a pubset** from within Timebars, Agilebars, or Costbars. See the [Cloud Publishing Guide](Common_07_Cloud_Publishing_Guide.md) for full publishing instructions. Each publish creates a new pubset record.

### Step 2 — Browse and select pubsets

Navigate to **Dashboard → Manage Pubsets** (`/dashboard/pubsets`). You will see all pubsets your RBAC role grants you access to. Use the checkboxes to select one or more pubsets to consolidate.

### Step 3 — Generate a dashboard source

With pubsets selected, click **Generate Dashboard Source**. You will be taken to the consolidation page (`/dashboard/pubsets/consolidated`) where you can:

- Review which pubsets are included
- Edit the auto-generated source name
- Click **Save Dashboard Source** to create the source

**Which resource pool the source uses.** A source holds one resource pool: the **customer's master resource pool**, the Costbars pubset whose owner ticked **Is MP** on the Costbars Cloud Publishing page (Tier 3). Include that pubset when you build the source. Pools in Timebars and Agilebars pubsets are ignored. With no master selected, the pool comes from the Costbars connected pubset, then another selected pubset, and the save dialog warns you. Maintain your pool in Costbars only (see [One Pool for Agile and Traditional Teams](Common_11_Supply_And_Demand_Grids_User_Guide.md#one-pool-for-agile-and-traditional-teams)).

### Step 4 — Set the active source

Navigate to **Dashboard → Manage Sources** (`/dashboard/sources`). You will see a list of all sources accessible to you. Click **Set Active** on the source you want to use. All reports will now draw from this source.

### Managing existing sources

From the Sources page you can:

- **View** source details (which pubsets are included, creation date)
- **Set active** to switch which source powers the dashboard
- **Delete** sources you no longer need

---

## Managing Pubsets

Navigate to **Dashboard → Manage Pubsets** (`/dashboard/pubsets`) to manage your enterprise pubsets.

### What you can do here

- Browse all pubsets you have access to (RBAC-filtered)
- See pubset status, product, owner, and creation date
- Select multiple pubsets and generate a consolidated dashboard source
- View an individual pubset report

### Pubset report

Click **View Report** on any pubset to open a read-only report for that single dataset at `/dashboard/pubsets/report/{id}`.

---

## The Executive Dashboard Home

**Route:** `/dashboard`

The home page provides an executive-level summary of your active dashboard source. It shows:

- Key portfolio metrics and health indicators
- Summary cards with quick-access links to reports
- Status of the currently active dashboard source

If no source is active, you will be guided to create one via the Manage Pubsets page.

---

## Reports

**Project → All Reports** (`/dashboard/reports`) shows every report with a short description.

### Menus by product

The dashboard shows the menus that go with the products you are licensed for:

| Menu | Agilebars | Timebars | Costbars |
|------|-----------|----------|----------|
| PPM | No | No | Yes |
| Project, Task, Agile, Pubsets | Yes | Yes | Yes |
| Resource | No | Yes | Yes |

With licences for more than one product you see every menu that any of them includes.

### Report dates

Each project keeps its own report date: the Report Date that was set in the app when its pubset was published. A dashboard source that combines pubsets can hold several, so reports that measure against a date show it per project.

The dates are saved with the dashboard source. For a source saved before this was added, the reports use the day the source was saved and say so. Save the source again to use the real report dates.

### Names, icons and view only

The menus are **PPM**, **Project**, **Task**, **Resource**, **Agile** and **Pubsets**. A report has the same name in the menu and at the top of its page, and the same name as in the app where it is the same report.

Nothing can be changed in Timebars Cloud. Where the app opens an edit form, the Cloud opens a printable report. Two icons stand beside the ID of a bar:

- **Metadata Dossier**, on every level: all the fields the Core Form shows for that level, by section
- **Charter Brief**, on projects: the project charter

Both have a **Print** button and an **Only fields with data** box; untick it to see what is still missing. To correct something, change it in the app and publish again.

---

## PPM reports

### Projects by Portfolio
**Route:** `/dashboard/reports/projects-by-portfolio`

Portfolios and their projects in one table. Choose a column set (PPM, charter, investment, variance and others), filter, sort any column and tick a level to see what is under a project. **Export CSV** saves what you see.

---

### PPM Cards Report
**Route:** `/dashboard/reports/ppm-cards`

A decision card per project: strategic value, ability to execute, final score (60 % and 40 %), the system decision, whether management selected it, investment alignment, health, cost and hours. Sort by any score or by cost.

---

### Drilldown from Portfolio
**Route:** `/dashboard/reports/portfolio-drilldown`

Open a portfolio down to its allocations with dates, cost, hours and health on every line. **Open to** shows a whole level at once.

---

### Portfolio Detail Report
**Route:** `/dashboard/reports/portfolio-detail`

One card per portfolio with its health, planned against forecast cost and hours, and its own report date. A source with more than one portfolio starts with a card for all of them. Open one of the two tabs on a card:

- **Portfolio Status and Balancing Report**: executive summary, budget and forecast, projects requiring attention, milestones, readiness of planned projects and proposals, resources, risks, strategic alignment, decisions and forward look. The written parts are the ones saved on the portfolio in the app.
- **PPM Analysis Score Cards** (the former Balanced Scorecard): strategic value, ability to execute, investment strategy, objectives and category, risk, resource and duration balance, each with its KPI.

Everything is view only. Change scores, tags and texts in Costbars and publish again.

---

### Portfolio Status and Balancing Report
**Route:** `/dashboard/reports/portfolio-status`

The full written report of one portfolio with its balance score cards, ready to print. It opens on the first portfolio; pick another one at the top. The same report is a tab on each card of the Portfolio Detail Report.

---

### Prioritization Matrix
**Route:** `/dashboard/reports/prioritization`

Composite scoring of every project based on health, cost performance, schedule performance, and risk level. Helps leadership decide which projects to continue as-is, restructure, or terminate. Output is a ranked list with a recommended action for each project.

---

### Bubble Chart
**Route:** `/dashboard/reports/bubble-chart`

A strategic scatter plot of **Strategic Value** vs **Ability to Execute** with bubble size representing project cost. Includes a selection algorithm and quadrant analysis to guide portfolio optimisation decisions. Adjust weights and thresholds interactively to simulate different selection scenarios.

---

### Financial Summary
**Route:** `/dashboard/reports/financial-summary`

Aggregates financial data across the entire portfolio including NPV, IRR, Payback Period, and ROM Estimates. Provides a single source of truth for portfolio cost analysis and investment return tracking across all included pubsets.

---

### Strategic Alignment
**Route:** `/dashboard/reports/strategic-alignment`

A heat map of **Investment Objective vs Category** showing where portfolio spend is concentrated. Quickly reveals whether the portfolio is aligned to your organisation's strategic priorities or skewed towards certain objectives.

---

### What-If Scenarios
**Route:** `/dashboard/reports/what-if`

An interactive simulation tool. Adjust Strategic Value and Ability to Execute weights and scoring thresholds to model different portfolio decisions and see the financial and health impact of each scenario. Useful for pre-planning workshops and scenario analysis.

---

## Project reports

### General Tabular View
**Route:** `/dashboard/reports/general-tabular`

Every bar from portfolio to allocation in one table, with eleven column sets, filters, level switches, sorting and **Export CSV**. The first column set follows the product: Agile, Schedule or PPM.

---

### Detail Cards
**Route:** `/dashboard/reports/detail-cards`

A card per bar with the seven health lights, planned, forecast and actual dates, cost and hours, status fields, and the description and notes. It starts with projects; tick another level for its cards.

---

### Baseline Variance
**Route:** `/dashboard/reports/baseline-variance`

The forecast against the baseline. Start and finish variances are work days: a minus is later than the baseline. Red is late or over. **Show** narrows the table to what starts late, finishes late, takes longer, or is over in hours or cost, and finds the bars without a baseline.

---

### Critical Path Analysis
**Route:** `/dashboard/reports/critical-path`

The same report as Critical Path Analysis in the app, for one project or all of them:

- **Projects**: report date, project finish, forecast finish, project float, and the number of critical items, problems and stale items
- **Longest path**: the chain of linked items that sets the finish
- **Task float**: total and free float in work days; red rows are critical
- **Schedule problems** and **Stale data**, each with a suggested fix

Work days leave out weekends and the holidays published with the project. The project finish is the Project Finish milestone (◆); without one the Project bar's finish is used (⚠). The report is view only: make the fixes in the app and publish again.

---

### Weekly Status
**Route:** `/dashboard/reports/weekly-status`

One project's week, the same report as Weekly Status in the app:

- health colours: the ones stored on the project, or a suggested colour when none is set
- an executive summary and a status summary written from the project's data, with the project manager's own saved text under them
- progress, variance to baseline, overdue tasks, top risks and issues, and the next two weeks

Pick the project at the top. **Copy as text** puts the whole report on the clipboard for an email. The report is view only: edit the summaries in the app and publish again.

---

### Print WBS
**Route:** `/dashboard/reports/print-wbs`

The work breakdown structure of a portfolio or project as a numbered outline with dates, hours and cost. Choose how deep it goes, tick **Descriptions** for a WBS dictionary, then **Print** or save as PDF. Risks, issues and change requests are left out.

---

### Risk Register
**Route:** `/dashboard/reports/risks`

A consolidated view of all identified risks across the entire portfolio (all pubsets in the active source). Each risk is scored for probability and impact. Includes mitigation plans and escalation tracking so risk owners can take action before issues materialise. The worst score comes first; the counts at the top filter the table.

---

### Issues Log
**Route:** `/dashboard/reports/issues`

Tracked issues across the entire portfolio, including impact assessment, mitigation status, and escalation levels. Use this log to ensure open issues are being actively managed and resolved.

---

### Change Requests
**Route:** `/dashboard/reports/change-requests`

Formal change requests affecting project scope, schedule, or budget. Tracks approval status and the financial or schedule impact of each change. Useful for governance and audit purposes.

---

## Task reports

### Task Tabular Report
**Route:** `/dashboard/reports/task-tabular`

Sub-projects, tasks and milestones with a choice of columns. **Show** has two shortcuts: **Overdue** (a start or finish before the project's own report date with no actual date entered) and **Milestone Horizon** (every milestone by date).

---

### Gantt Report
**Route:** `/dashboard/reports/gantt`

The published schedule on a scale of weeks, months or quarters. The dark part of a bar is what is complete, the grey line under it is the baseline, the red dashed line is the report date of that project. A predecessor link is red when a bar starts before its predecessor finishes.

---

## Resource reports

### Supply and Demand Grids
**Route:** `/dashboard/reports/supply-demand`

The Supply and Demand grids of the Allocator, for one pubset or a whole source. Choose hours or FTE, weekly or monthly, and group by project, resource, role, department or location. Five rows on top compare the pool with the work:

| Row | What it is |
|-----|------------|
| Supply Target | Planned capacity: the Generic resources |
| Supply Pool | Real capacity: the Human resources, less their days off |
| Variance (ST-SP) | Target minus pool. Positive: hire more |
| Demand | All allocations in the grid |
| Variance (SP-D) | Pool minus demand. Negative: more work than people |

Red numbers are over the capacity of that resource or role. **Stacked chart** shows the same demand as bars with the Supply Pool as a line, and **Export CSV** saves the grid. When you pick a role, supply shows that role only.

Supply comes from the source's one resource pool (the customer's master resource pool). Demand comes from allocations in every included pubset. Agilebars has no allocations, so its pubsets add no demand. The first month is the one of the earliest report date in the source; the Projects grid shows each project's own.

See the [Supply and Demand Grids guide](Common_11_Supply_And_Demand_Grids_User_Guide.md) for how to read the numbers.

---

### Shared Resource Pool
**Route:** `/dashboard/reports/resources`

Comprehensive resource capacity and allocation data drawn from all pubsets in the active source. Shows availability by role, location, and department alongside current assignments. Use this report to understand where your resource capacity sits across the organisation.

---

### Resource Cost Charts
**Route:** `/dashboard/visualizations/cost-charts`

Interactive pie charts showing resource cost distribution across four dimensions: by project, by role, by location, and by department. Drill into any segment to see the contributing detail. Covers all pubsets in the active source.

> **Prerequisite:** Resource data must be preprocessed before these charts will display. See [Preprocessing Resource Data](#preprocessing-resource-data).

---

## Agile reports

### Burndown Charts
**Route:** `/dashboard/visualizations/burndown`

Hours of work remaining per work day, with the Current Forecast against the Planned (Baseline) and a line at the project's own report date. Pick a sprint, project or sub-project at the top.

- A chart you ran in the app and published is shown as it was, one for each report date.
- **From the published task bars** works the curve out from the tasks with the same rules: each task burns evenly over its own work days. The baseline line needs a baseline.

---

## Facility Schedule (Gantt)

**Menu:** Task → Facility Schedule. **Route:** `/dashboard/facilities`

The Facility Schedule presents facility and shop tasks as a Gantt chart. Filter by schedule type and task status to focus on specific workstreams. Use this view for operational planning when projects involve physical facilities, workshops, or lab schedules.

---

## Preprocessing Resource Data

**Route:** `/dashboard/settings/preprocess`

Before the Resource Cost Charts can display data, the allocation rows in your active dashboard source must be extracted and reshaped into the resource calculations format (`tbrescalcs2`).

### When to preprocess

- After setting a new active dashboard source
- If resource charts show no data or stale data

### How to preprocess

1. Navigate to **Dashboard → Settings → Preprocess Resource Data**
2. Confirm the active dashboard source shown is the correct one
3. Click **Run Preprocess**
4. Wait for the operation to complete (a confirmation message will appear)
5. Return to the visualization pages — charts should now display updated data

> **Note:** Preprocessing overwrites the previous resource calculations data for your organisation. If you switch the active source, run preprocess again before viewing resource charts.

---

## Quick Reference

| Task | Where to go |
|------|-------------|
| View executive summary | `/dashboard` |
| Browse all reports | `/dashboard/reports` |
| Create a dashboard source | `/dashboard/pubsets` |
| Switch active source | `/dashboard/sources` |
| Read one project's weekly status | `/dashboard/reports/weekly-status` |
| Check the critical path and float | `/dashboard/reports/critical-path` |
| View resource cost charts | `/dashboard/visualizations/cost-charts` |
| Compare supply and demand | `/dashboard/reports/supply-demand` |
| View burndown charts | `/dashboard/visualizations/burndown` |
| Explore the hierarchy | `/dashboard/reports/portfolio-drilldown` or `/dashboard/reports/general-tabular` |
| See everything about one bar | the Metadata Dossier icon beside its ID |
| Print a project charter | the Charter Brief icon beside the project's ID |
| View the Facility Schedule (Gantt) | `/dashboard/facilities` |
| Refresh resource chart data | `/dashboard/settings/preprocess` |
| Manage user roles | Strapi Admin → Content Manager → Users |

### Roles at a glance

| Role | Create Sources | See All Pubsets | See Own Pubsets | See Granted Pubsets |
|------|:--------------:|:---------------:|:---------------:|:-------------------:|
| Administrator | ✓ | ✓ | ✓ | ✓ |
| Project Manager | ✓ | — | ✓ | ✓ |
| Team Member | — | — | ✓ | ✓ |
| No role | — | — | — | — |

---

## Related Help Topics

- [Personal Dashboard Guide](Common_08_Personal_Dashboard_Guide.md) — Single-pubset dashboard with zero configuration

- [Cloud Publishing Guide](Common_07_Cloud_Publishing_Guide.md) — How to publish data to the cloud and manage pubsets
- [Local Reports Guide](Common_05_Forms_Reports_And_Graphs_Guide.md) — Reports available within client applications
- [Data Synchronization, Backup, Recovery and Retention Guide](Common_04_Data_Synchronization_Backup_Recovery_And_Retention_User_Guide.md) — Understanding the data model
- [User Interface Guide](Common_02_User_Interface_Guide.md) — Navigate the client apps
---

## Support

**Need Help?**
- Knowledge Base: `www.timebars.com/knowledgebase`
- Email Support: jcox@tbcox.com
- Phone: (613) 255-5374

---

*For technical issues, contact your system administrator or the Timebars support team.*
