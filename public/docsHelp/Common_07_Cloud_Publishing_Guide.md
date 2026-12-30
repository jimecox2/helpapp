![Timebars Logo](/images/help/logos/timebars-ltd-logo-final.png)
---

# Cloud Publishing and Bulk Operations Guide

**Applies to**: Agilebars, Timebars, Costbars
**Version**: 2.3
**Last Updated**: 2026-09-26

---

## Table of Contents

1. [Overview](#1-overview)
2. [Account Registration & Subscription](#2-account-registration--subscription)
3. [Logging In to Timebars Cloud](#3-logging-in-to-timebars-cloud)
4. [Publishing Page Interface](#4-publishing-page-interface)
5. [Viewing Pubsets](#5-viewing-pubsets)
6. [Publishing to the Cloud](#6-publishing-to-the-cloud)
7. [Downloading from Cloud to Local (Re-Hydrate)](#7-downloading-from-cloud-to-local-re-hydrate)
8. [Clearing a Published Dataset](#8-clearing-a-published-dataset)
9. [License and Activation](#9-license-and-activation)
10. [Cross-Device Synchronization](#10-cross-device-synchronization)
11. [OpenProject Sync](#11-openproject-sync)
12. [Bulk Update](#12-bulk-update)
13. [Re-Publish with Scheduling Engine](#13-re-publish-with-scheduling-engine)
14. [Project Trends](#14-project-trends)
15. [Support Resources](#15-support-resources)
16. [Quick Reference](#16-quick-reference)

---

## 1. Overview

Cloud Publishing is an **optional feature** that allows you to securely upload your project data from the client applications (Agilebars, Timebars, or Costbars) to the Timebars Cloud. The Cloud Publishing page is the central hub for managing data between your local browser (IndexedDB) and the Timebars Cloud. From here you can:

- **Publish** your local project data to the cloud for sharing and dashboards
- **Download** a published dataset back into your local browser
- **Clear** published data from the cloud
- **Bulk Update** specific fields across multiple published datasets at once
- **Re-Publish** datasets with recalculated scheduling engine data
- **Sync** with OpenProject (external PM system)

Published datasets are called **Pubsets**. Each pubset is a complete snapshot of your project data stored in the cloud. The active pubset feeds your Personal Cloud Dashboard.

**Key Benefits:**
- **Cloud Dashboard Access**: View interactive reports and charts from any device
- **Cross-Device Sync**: Work on one device, continue on another
- **Data Backup**: Secure cloud storage for your project data
- **Team Collaboration**: Share data with stakeholders (requires individual licenses)
- **Real-Time Updates**: Publish changes instantly to the cloud

**Important Notes:**
- Publishing is entirely optional—client apps work fully offline
- Your local data remains in the browser unless you choose to publish
- Cloud Publishing requires an active subscription
- Data is encrypted during transmission (HTTPS/TLS)
- You must log in each session — credentials are not saved or persisted

---

## 2. Account Registration & Subscription

### Create an Account

1. **Register**: Visit www.timebars.com/register, provide your email address and create a secure password, then click "Register"
2. **Verify Email**: Check your email for the verification link and click it to confirm your account

### Choose a Subscription Plan

1. Navigate to www.timebars.com/pricing and review available subscription tiers
2. Select a plan based on your needs — you can purchase up to 10 PubSets depending on tier
3. Complete the credit card transaction; your license activates automatically
4. Log in at www.timebars.com/login to view subscription details and manage PubSets

**Subscription Includes:**
- Client application license (Agilebars, Timebars, or Costbars)
- Cloud Publishing capabilities
- Cloud Dashboard access
- Number of PubSets based on tier
- Technical support

---

## 3. Logging In to Timebars Cloud

### Steps

1. Navigate to the publishing page from the main menu (**Main Menu > Publish**)
2. You will land on the **Login** tab
3. Enter your **Email** and **Password**
4. Click **Cloud Login!**

### What Happens

- Your credentials are validated against the Timebars Cloud authentication service
- On success, a green message appears: *"Login successful! Your pubsets are loaded."*
- After 1 second the page switches to the **Pubsets** tab showing your datasets
- The Pubsets (Cards) and Pubsets (Table) tabs become visible

**Note:** The cloud login is a **secondary login** separate from your local app login, providing an additional security layer. Your data requires both local app login AND cloud login to access.

### Important Notes

- You must log in each session — credentials are not saved or persisted
- No cookies or tokens are stored between sessions
- If you try to access other tabs before logging in, you will be redirected back to the Login tab

---

## 4. Publishing Page Interface

### Tab Navigation

The publishing page has six tabs:

| Tab | Visible | Purpose |
|-----|---------|---------|
| **Login** | Always | Cloud authentication |
| **Pubsets (Cards)** | After login | Card-style view of your pubsets |
| **Pubsets** | After login | Table view with sorting and filtering |
| **OpenProject** | Tier-3 licenses only | Sync projects, bars and people with OpenProject (see section 11) |
| **Bulk Update** | Always | Bulk data operations across pubsets (an Administrator works across the whole customer — see section 12) |
| **Re-Publish** | Always | Download, recalculate, and republish (Administrator: whole customer — see section 13) |

**Tier-1 licenses** include no pubsets, so the Publish icons (main menu, canvas toolbar and the dashboard **Publish!** button) are hidden and the Publishing page is not available.

Click any tab button to switch. The active tab is highlighted with a blue underline.

### Top Navigation Bar

The blue navigation bar at the top of the publishing page provides quick actions:

| Button | Action |
|--------|--------|
| **Show License** | Displays your current license tier, product code, and expiration date |
| **Recalculate All** | Runs all system calculations (hierarchy names, rollups) to ensure data accuracy before publishing |
| **Dashboard** | Opens your Personal Cloud Dashboard in a new browser tab |
| **Purchase** | Opens the Timebars pricing page to buy or upgrade a license |
| **Sync Users** | Admin-only: syncs resource pool data to portal user accounts |
| **Close** (X icon) | Closes the publishing page and returns to the main application |

---

## 5. Viewing Pubsets

After logging in, your pubsets are displayed in two views:

### Pubsets Are by Product

Each pubset is tagged with the product that published it (Agilebars, Timebars or Costbars).
The Publishing page in each app shows only the pubsets of **that app's product**: Agilebars
lists Agilebars pubsets, Timebars lists Timebars pubsets, and so on. This applies to the
Pubsets tabs, **Bulk Update** and **Re-Publish**.

- A pubset with no product tag is not listed anywhere in the apps. Contact support to have it tagged.
- **Timebars Cloud** (cloud.timebars.com) is the one place that shows your pubsets of every product together.
- An Administrator who bulk updates or re-publishes for the whole customer logs in to each product in turn.
- The master resource pool link (a Timebars pubset using a Costbars master pool) is not affected.

### Card View

- Shows each pubset as a card with its name and action buttons
- The **active pubset** (the one feeding your Cloud Dashboard) has a **blue background**
- Use this view for a quick visual overview

### Table View

- Shows all pubsets in a sortable, searchable table
- Columns: Active status, Pubset Name, ID, Published Date, Published By, Customer ID, Actions
- Click column headers to sort; use the search box to filter by name, owner, or customer ID
- The active pubset is highlighted in blue
- Action buttons for each pubset: **Download**, **Publish**, **Clear**

---

## 6. Publishing to the Cloud

Publishing takes all your local project data and uploads it to a pubset in the cloud.

### Prerequisites

- Active Timebars Ltd. subscription
- Client application installed and running
- Project data created in the client application
- Internet connection
- Logged into the client app locally (gold icon, top right) AND the cloud (see Section 3)

### Steps

1. Go to the **Pubsets** tab after logging in
2. Click the **Publish** button next to the target pubset
3. Enter a name for the pubset when prompted (or keep the existing name)
4. Wait 3–5 seconds for publishing to complete

### What Gets Published

All six data stores are uploaded:

| Store | Content |
|-------|---------|
| **tbTimebars** | Tasks, projects, milestones, allocations (scheduling data) |
| **tbMetaData** | Extended metadata: descriptions, status, priority, assessments |
| **tbResources** | Resource definitions (people, roles, teams) |
| **tbTags** | Picklist tag definitions with colours and groupings |
| **tbFields** | Dynamic form field configurations |
| **tbCoreReport** | Report configurations and settings |

After the stores are published, the system also updates RBAC fields (role-based access control) and enterprise metadata (customer ID, access grants).

### Dashboard PubSet vs Storage PubSets

- **Blue Background PubSet** — your **Dashboard PubSet**: directly connected to the Cloud Dashboard. Publishing here updates all dashboard reports and charts immediately.
- **White Background PubSets** — **Storage PubSets**: used for backup and cross-device synchronization. Publishing here does **not** update the dashboard.

**Best Practice:** Use the blue Dashboard PubSet for day-to-day work. Use white PubSets for backups and snapshots.

### After Publishing

- A green toast notification confirms: *"Publishing complete, go to dashboard to see results!"*
- Your data is immediately available in the Personal Cloud Dashboard

---

## 7. Downloading from Cloud to Local (Re-Hydrate)

Downloading restores a published dataset from the cloud into your local browser.

### Steps

1. Go to the **Pubsets** tab
2. Click the **Download** button next to the pubset you want to restore
3. Confirm by entering **y** when prompted: *"Over-write local data?"*
4. Wait for the download to complete

### Important

- **This overwrites all your local data** with the cloud pubset's data
- If you cancel (enter **n**), your local data is not affected
- All six stores are replaced with the downloaded data
- The tbMdJoined table is automatically rebuilt after download
- No page reload is required — views update automatically
- Ensure you have published any unsaved local work before re-hydrating

---

## 8. Clearing a Published Dataset

Clearing removes all data content from a pubset in the cloud while keeping the pubset container.

### Steps

1. Go to the **Pubsets** tab
2. Click the **Clear/Delete** button next to the pubset
3. Confirm the action when prompted

### What Happens

- All six store fields are set to empty arrays
- The pubset container (name, owner, dates) is preserved
- You can publish new data to the same pubset later
- Your local IndexedDB data is **not affected**
- If the cleared pubset was the active pubset, the Cloud Dashboard will show empty data

---

## 9. License and Activation

### License Tiers

| Tier | Edition | Products | Pubsets | Features |
|------|---------|----------|---------|----------|
| **Tier-1** | Local | ABT01, TBT01, CBT01 | 0 | Local only — no cloud publishing; Publish icons are hidden |
| **Tier-2** | Standard | ABT02, TBT02, CBT02 | per product | Cloud publishing; the Enterprise Dashboard shows your connected pubset |
| **Tier-3** | Enterprise | ABT03, TBT03, CBT03 | per product | Tier-2 plus Dashboard Sources that combine pubsets, the master resource pool (Is MP / Use MP, Timebars and Costbars) and OpenProject sync |

You can hold one active license per product (for example ABT01 and CBT03). Each app uses the license
of its own product. Timebars Cloud uses your highest tier, so one Tier-3 license gives you the
Enterprise edition there. Choose the active license for each product on **My Orders** at www.timebars.com.

### Enterprise, multi-user licences (companies)

A **personal licence** is for one person and is bought on each product's page at www.timebars.com.
A company buys **Enterprise, multi-user** licences instead, and only on **Costbars Enterprise (CBT03)**:

1. On the Costbars Enterprise page choose **Enterprise, multi-user**, enter the company name, and pick the
   number of **Costbars**, **Timebars** and **Agilebars** Enterprise seats and the months. Each product is
   priced at its own Enterprise price, all in one payment. A product can be 0; at least 2 seats in total.
2. The buyer becomes the company's **Administrator** and holds one seat of each product bought. Every
   product ends on the same date.
3. After payment the order confirmation (and **Your organisation** at www.timebars.com) shows the
   **join code**. Send it to your team.
4. Each person registers at www.timebars.com, signs in, opens **Customer Links → Your Organisation** (top
   right, or in the menu on a phone), pastes the join code and takes a seat of each product they need. A seat is that person's licence for the product.

The Timebars Enterprise (TBT03) and Agilebars Enterprise (ABT03) pages sell personal licences only, and
point companies to Costbars Enterprise. Someone who already has a product through their company cannot
buy a personal licence of the same product.

**Renew or add seats.** The Administrator opens **Your organisation → Renew or add seats** (or Renew on
My Orders), which goes to the Costbars Enterprise page:

- **Renew**: choose the products and seats for the next months. The renewal starts on the company's
  expiry date, and the team keeps its seats. A product cannot go below the seats in use; set it to 0 to
  let it end on the expiry date. A product added at renewal starts at once and ends with the others.
- **Add seats or a product now**: more seats, or a product the company does not have yet, charged for the
  months left. Everything still ends on the company's date.

**More than one Administrator.** A company can have several Administrators, for example two people in the PMO.
The person first joins with the join code and takes a seat. Then an Administrator signs in at
www.timebars.com, opens **Customer Links** (top right, or in the menu on a phone) and clicks **Set
Administrators** (the same button is on My Orders), picks the person and presses **Make Administrator**. This is also how a buyer who
does not use the products hands the role to someone who does. Any Administrator can also press **Remove Administrator role** for another one, the
original buyer included, who then becomes a Project Manager and keeps their seat. The last Administrator cannot
be removed. The contract, its order and its receipts stay with the person who paid. When another Administrator
renews, the new contract and its receipt belong to them, and the earlier buyer keeps a normal seat.

**Timebars Cloud.** An Administrator can also manage people on **Users, Roles & Seats**
(menu of the same name, cloud.timebars.com): set each person's role, tick or untick their seat of each product,
and set a new one-time password. **Import people from the resource pool** shows what will happen to each person
(new account with a one-time password and a seat, Timebars by default; role update; seat given) and one
**Apply** does it. Setup details: [Administrators Guide](Administrators_Guide.md#102-enterprise-companies-seats-and-self-managed-licensing).

The exact numbers for each product are on the pricing page. They come from your
purchased product and are downloaded each time you log in (gold icon, top right):

| License limit | What it counts |
|---------------|----------------|
| **Bars** | Every row below the Project level — Sub-Projects, Tasks, Allocations, Milestones, Gates, Risks, Issues and Notes |
| **Projects** (Backlogs in Agilebars) | L2 Project bars |
| **Cloud Pubsets** | How many pubsets you own — missing ones are created each time you log in to the cloud |
| **Spreadsheets** / **Training** | Shown in **Show License**; not enforced by the app |

A blank limit means unlimited. When a limit is exceeded, the New Bar menu is hidden and
publishing is disabled until you remove rows or upgrade. Log in again after an upgrade so
the new limits are downloaded.

### Activation (One-Time Setup)

Pubsets are created automatically when you log in to the cloud on the Publishing page.
Each cloud login re-reads your license and tops your pubsets up to the number it includes:

1. On your first login the system creates all your pubset containers
2. The first pubset is marked as active (feeds the Cloud Dashboard)
3. Remaining pubsets are inactive (for backup or testing)
4. After an upgrade, the next cloud login adds the extra pubsets (inactive)

Pubsets are never deleted automatically — after a downgrade you keep the ones you have.
Only the person who purchased the license gets pubsets created; team members see the
pubsets shared with them. After activation, your PubSets are permanent until you manually clear them.

### When Your License Expires

A license is good to the **end** of its expiry date, then has **7 days of grace**:

| Stage | What happens |
|-------|--------------|
| **Active** | Everything works |
| **Grace** (7 days after the expiry date) | Everything still works, publishing included. An orange message at login, in the top menu and when you publish gives the date publishing stops |
| **Expired** (after the grace period) | The app keeps working on this device with the same limits, and you can still download your pubsets. Writes to the Cloud and OpenProject are blocked: **Publish**, **Bulk Update**, **Re-Publish**, **Is MP / Use MP** and the **OpenProject** tab. The top menu says the license expired, with a link to **My Orders** |

In **Timebars Cloud**, an expired license is handled when you sign in:

- Your expired order is set inactive, and you are sent once to **My Orders** at www.timebars.com to renew.
  After that you can keep using the Cloud and download your own pubsets.
- An expired Tier-3 license no longer gives the Enterprise pages (for example Dashboard Sources).
- Team members with no order of their own follow their company's Administrator. When that license
  expires they see *"Your company's license expired, contact your administrator."* and are not redirected.

To renew, buy a new order or make another order active on **My Orders**. Renewing early adds the new
months to the end of your current license. Log in again so the app downloads the new license.

### Viewing Your License

Click **Show License** to see your product code, expiration date and license limits:

```
TBT02,expires on: 31-Dec-2026, Bars 500, Projects 10, Pubsets 2, Spreadsheets 2, Training: Not included
```

---

## 10. Cross-Device Synchronization

The Timebars Cloud enables seamless work across multiple devices.

### Scenario: Work on PC, Continue on iPad

**On Your PC (Primary Device):**
1. Work on your project data normally
2. Choose **Main Menu > Publish** and log in to cloud service
3. Click **Publish** on your Dashboard PubSet (blue background)

**On Your iPad (Secondary Device):**
1. Open the same client app and log in locally (gold icon, top right)
2. Choose **Main Menu > Publish** and log in to cloud service
3. Click **Download** on the Dashboard PubSet — your project data loads
4. Continue working where you left off

**Syncing Changes Back:**
- After making changes on the iPad, click **Publish** to sync back to the cloud
- Back on the PC, click **Download** to get the latest changes

**Key Rules:**
- Always publish after making changes
- Always download before starting work on a different device
- Downloading will overwrite local data — save any local work first

### Real-Time Dashboard Access

After publishing, click the **Dashboard** button in the top nav bar, or visit www.timebars.com/dashboard from any browser. The dashboard is touch-optimized and works on tablets and phones.

---

## 11. OpenProject Sync

The **OpenProject** tab on the Publishing page connects Timebars to an OpenProject
instance and moves data in either direction, one project at a time. It is available on
**Tier-3 licenses only** (ABT03, TBT03, CBT03); on other licenses the tab is hidden.

Before anything syncs, three things have to be true: Timebars knows which instance to
talk to, the two systems agree on what each field is called, and the project has a
declared owner. The tab is laid out in that order — the scenario checkboxes at the top
for day-to-day running, the **OpenProject Integration** buttons below them for the
set-up and repair work you do less often.

---

### A note on wording: projects, and everything under them

OpenProject calls **every** scheduled row beneath a project a *work package*. Timebars
does not — it has levels, and the level is what decides where a row goes:

| Timebars | Becomes, in OpenProject |
|---|---|
| **L2 Project** (green bar) | an OpenProject **project** |
| **L3 Sub-Project** (orange bar) | a row of type **L3 SP/WP** |
| **L4 Task** | **L4 Task** |
| **L4 Task** with subtype Risk / Issue / CR | **L4 Risk** / **L4 Issue** / **L4 CR** |
| **L4 Milestone** | **L4 Milestone** |
| **L5 Allocation** (gold bar) | **L5 Allocation**, carrying the assignee |

An OpenProject user who says "work package" almost always means what Timebars calls a
**Sub-Project** — the L3 row, which is why its OpenProject type is named `L3 SP/WP`. The
rest of this section says *Sub-Project*, *Task* and *Allocation* rather than *work
package*, because those are the words on your bars.

**L1 Portfolio does not travel.** OpenProject has no type for it. A sync run always
starts at a Project and covers everything under it.

---

### 11.1 Point Timebars at your instance

| Control | What it does |
|---|---|
| **OpenProject URL** | The instance every sync talks to. Type `op.yourcompany.com` — the scheme and any trailing slash are tidied for you. Saved to your settings as the admin panel row **`apOpUrl`**, so it survives a reload and a change of instance no longer needs a rebuild. Leave it empty and the build-time default is used. |
| **Test Connection** | Reads your identity and the instance's type list. It confirms the API key works and prints the work package type ids this instance actually has. Run it first, every time; almost every "nothing happened" report starts here. |

Types are matched **by name at run time, never by id** — a customer's `L5 Allocation`
is not necessarily id 13 — so a type renamed in OpenProject admin stops resolving until
the name matches again.

---

### 11.2 The four scenarios

Each project has a **sync master**: the side that owns it, held in `tbMDSyncMaster`.
The create steps set it; the update steps refuse to run against a project the other way
round, and name the button to press instead. Changing master is a deliberate edit on the
project, not something a run does behind you.

| | Timebars is master | OpenProject is master |
|---|---|---|
| **Create** | **A1** — create the project and every row under it in OpenProject | **B1** — create the project and every bar under it in Timebars |
| **Update** | **A2** — update OpenProject, creating anything missing | **B2** — update Timebars, creating anything missing |

Tick the box and you are asked for the project id — a Timebars `tbID` for A1 and A2, an
OpenProject project id for B1 and B2. Each run previews what it will do and asks once
before writing.

There is **no separate bulk-create step**. A2 and B2 create what is missing as part of
the update, so a project that has grown since the last run does not need a different
button. A row that has been deleted on the master side is **reported, never deleted** on
the other — removals stay a human decision.

**A2 recalculates the hierarchy and rollups before it sends**, so the numbers that reach
OpenProject are the ones the app would show you.

Every run writes its progress into the feedback list under its own checkbox, and every
row it could not carry is named with the reason. Read those lines before assuming the
run worked.

---

### 11.3 The Integration buttons

| Button | Reads | Writes | When to use it |
|---|---|---|---|
| **Test Connection** | OpenProject | nothing | first, and whenever a run behaves oddly |
| **Discover OP Configuration** | OpenProject | nothing — four CSVs to your Downloads folder | after any field or picklist change in OpenProject admin |
| **Reconcile with OpenProject** | OpenProject | tbSchema, tbTags and tbResources in Timebars, plus five CSVs | straight after Discover, and after every OpenProject configuration change |
| **Create OP Users & Groups** | tbResources | OpenProject users and groups | when setting up people, once the resource pool has emails |
| **Create "All Users" Group** | OpenProject | an *All Users* group holding everybody | when a permission has to be granted to everyone at once |

**Discover** walks the Project, Work Package and User schemas and writes nothing at all —
it is safe to run any time.

**Reconcile** is the one that closes the loop. It matches every Timebars field and every
picklist value against OpenProject **by name**, and records the ids it finds. Those ids
are per-instance — your `customField107` is not another customer's — so they are never
typed by hand, and reconciling them from the live instance is the entire point of the
button. It previews, then asks before writing, and it changes IndexedDB only. Take a
backup first if you want a way back.

Two things Reconcile deliberately does **not** do:

- **It never writes to OpenProject.** OpenProject's API cannot create a custom field or a
  picklist value, so those are added in its admin screens — Reconcile tells you which ones
  are missing and downloads the list.
- **It never sets Sync Yes/No.** Whether a field travels is your decision, held in the
  workbook; an id is a fact about the instance, and Reconcile now records one for every
  field that declares a mapping whether or not that field is switched on.

---

### 11.4 Where the field mapping lives

The mapping is **data, not code**. Two workbook sheets own it, and two reports in the app
show it.

**The Schema sheet** (`tbSchema`) is the master field list — one row per field in the
system. Alongside each field's label, type and purpose it carries the OpenProject columns:

| Column | Meaning |
|---|---|
| `tbSchOpSyncYN` | **Sync Yes/No** — whether this field travels at all. Yours to set; nothing else writes it |
| `tbSchOpTableName` | which level it maps at — Project, WP, or Users |
| `tbSchOpFormat` | OpenProject's own type for the field, which decides the payload shape. `Formattable` is what routes a rich text field onto the markdown path |
| `tbSchOpFieldName` | the field's **label** in OpenProject — the name its admin UI shows |
| `tbSchOpInternalName` / `tbSchOpInternalNameWP` | the `customFieldNN` ids, at project and work package level. **Written by Reconcile, never by hand** |

**The Tags sheet** (`tbTags`) does the same for every picklist value: `tbTagOpFieldName`
and `tbTagOpInternalName` say which OpenProject field the value belongs to, and
`tbTagOpTagName` / `tbTagOpCustomOptionID` hold the value's own name and id in OpenProject
— again filled in by Reconcile.

In the app, both are visible and partly editable:

| Report | Where | What you can do |
|---|---|---|
| **Schema Values** | Report Menu → Other | Search and filter the whole field list; **OP Field** and **OP Internal** are shown and locked, because the picklist values join to them and a rename here would orphan them. Label, purpose, width, alignment, Validate and Mandatory are editable |
| **Picklist Values** | Report Menu → Other | Filter to one picklist and open a value. Its **OpenProject Mapping** section lets you pick **OP Field** and **OP Internal** from the names the Schema table owns; **OP Value** and **OP Custom Option ID** are read-only, because OpenProject owns those |
| **Config Integrity** | Report Menu → Other | The standing check across Schema, Tags, Fields and CoreReport. Run it after every spreadsheet import — the drift it finds never throws an error on its own |

`Sync Yes/No`, the level and the format are **workbook columns and are not editable in the
app**, on purpose: turning a field on or off is a configuration decision that has to
survive the next spreadsheet import, and the workbook is what both stores are rebuilt from.

> **The loop to remember.** Discover and Reconcile write to the browser's database and to
> your Downloads folder. The workbook is what Timebars is rebuilt from on the next import.
> Until the reconciled ids are pasted back into the Schema and Tags sheets, the next import
> throws the reconciliation away. That is what `tbSchemaForWorkbook.csv` and
> `tbTagsForWorkbook.csv` are for.

---

### 11.5 Two things that travel outside the mapping

Almost everything the sync sends is a **custom field** in OpenProject, and the Schema sheet
says where each one goes. Two project attributes are not custom fields, and so cannot be
described in the Schema sheet at all:

| In OpenProject | What it is |
|---|---|
| **Description** | the block of text at the top of the project overview page |
| **Status** | the coloured chip beside the project name — On track, At risk, Off track and three more |

These are OpenProject **built-ins**. The Schema sheet's internal-name columns hold
`customFieldNN` ids, Reconcile regenerates them from what OpenProject reports about its
*custom* fields, and a built-in appears nowhere in that walk — so a built-in name typed into
the workbook by hand would be wiped by the next Reconcile run. Both are therefore written by
the sync itself, and **the workbook needs no change for either**.

**This is in addition to the mapping, not instead of it.** `tbMDDescription` still travels to
the *TB Description* custom field and `tbMDHealth` still travels to *Schedule Status*, exactly
as before. What changed is that the same two values now also fill the OpenProject built-ins,
so a project reads correctly to somebody looking at the stock OpenProject page who has never
heard of Timebars.

**Description.** The project's `tbMDDescription` is converted to markdown and written to the
OpenProject description. A blank description is **not** sent — an update will not wipe text
somebody typed in OpenProject just because the Timebars field has not been filled in yet.

**Status** comes from the project's **Health** (`tbMDHealth`, the *Schedule Status* picklist),
not from Timebar Status. OpenProject's project status answers *"is this project in trouble"*
rather than *"what stage is it at"*, which is the question Health answers too:

| Timebars Health | OpenProject project status |
|---|---|
| On schedule | On track |
| Early | On track |
| Slipping | At risk |
| Late | Off track |
| Blocked | Off track |
| Completed | Finished |
| Not Assessed | Not started |

The seven values above are the whole table, and it is **fixed in code**. OpenProject's six
project statuses are a closed set it does not let an administrator add to, so unlike a work
package status there is no id to reconcile and nothing that can drift.

A Health value outside that list — one added to the Tags sheet but not to the table above —
is reported in the run's feedback list and in its anomaly CSV. What happens then depends on
the scenario: **A1** creates the project as *On track*, and **A2** leaves the project's
status in OpenProject exactly as it is rather than resetting it. The same applies to a
project whose Health is blank.

**Work packages are not affected.** Their own description and status fields are untouched by
this and continue to travel only as the custom fields the Schema sheet names. A work package
status in OpenProject is an administrator-defined, per-instance list with numeric ids — a
different problem from the fixed six above, and not one this table speaks for.

---

### 11.6 The CSV files, and what each one is for

Every button and every run downloads its findings, so you are never reading a mapping
problem off a screen. All of them land in the browser's Downloads folder.

**From Discover — what OpenProject actually holds:**

| File | What it answers |
|---|---|
| `opFields.csv` | every custom field on this instance, at every level |
| `opCustomOptions.csv` | every picklist value on this instance |
| `opFieldComparison.csv` | only the fields where OpenProject and `tbSchema` **disagree** |
| `opTagComparison.csv` | only the picklist values where OpenProject and `tbTags` **disagree** |

The two comparison files are the ones to open first: they are short by design, and a field
that is not in them is a field that is already fine.

**From Reconcile — what to do next:**

| File | What it answers |
|---|---|
| `tbSchemaForWorkbook.csv` | the **whole** Schema sheet in sheet column order, ids filled in. Paste it over the sheet, below the header rows |
| `tbTagsForWorkbook.csv` | the same for the Tags sheet |
| `opFieldsToCreate.csv` | the fields a Timebars row names that this instance does not have. **Admin-UI work** — the API cannot create them |
| `opRemainingWork.csv` | the picklist values still to add in OpenProject. Same — admin UI |
| `opUnmatchedPeople.csv` | resources with no matching OpenProject user, so an assignee cannot be set |
| `currentOPFormFieldConfigStatus.csv` | **every field each work package type must have on its OpenProject form** - where the requirement comes from, whether `tbSchema` maps it, and whether the form exposes it today. The list to configure a type's form from |

The two workbook files are written **whether or not** you confirm the write into Timebars,
because they describe what would change either way.

**From a run — what did not carry:**

`opSyncAnomalies_A1.csv`, `_A2.csv`, `_B1.csv`, `_B2.csv` — one row per thing worth knowing
about that run, at three severities:

| Severity | Meaning |
|---|---|
| **blocked** | did not sync. Something has to change before it will |
| **guessed** | synced, but on a fallback rather than an exact match. Worth a look |
| **note** | nothing was lost; worth knowing |

A run whose anomalies are all notes is a clean run. The same lines are printed on screen as
the run goes, so the CSV is the copy you can sort, filter and send to whoever owns the fix.

---

### 11.7 When a field will not sync

Almost every "the field is empty in OpenProject" report is one of five things, and the
files above name which:

1. **`Sync Yes/No` is not `Yes`** on that `tbSchema` row. Nothing else is wrong; the
   workbook has decided the field does not travel.
2. **The field does not exist in OpenProject yet** — it is in `opFieldsToCreate.csv`. Add
   it in OpenProject admin, then Reconcile.
3. **The labels disagree.** Matching is by label, so `Cost Centre` against `Cost Center`
   resolves at neither level. `opFieldComparison.csv` lists exactly these.
4. **The field exists but is not on that type's form.** OpenProject refuses a value for a
   field the type does not expose, so the run drops it and says so. Fixing it is
   **Administration → Work packages → Types → *type* → Form configuration**, by hand —
   OpenProject has no API for form configuration. A run names each such field **once**, at
   the top, and only for fields that belong on that type; `currentOPFormFieldConfigStatus.csv`
   from Reconcile is the full list, type by type.
5. **A picklist value has no option id** — it is in `opRemainingWork.csv`. Add the value in
   OpenProject admin, then Reconcile.

Order of operations, whenever anything changes on either side: **change it → Discover →
Reconcile → paste the two workbook CSVs back into the sheets → run A2 or B2.**

---

### 11.8 Formatted text fields

43 metadata fields hold formatted text — descriptions, executive summaries, options
analyses and the rest of the Charter and Assessment content. They are stored in Timebars in
the editor's own format and **converted at the sync boundary**: Timebars sends markdown,
and markdown coming back is converted for display. Nothing reaches OpenProject as raw
markup, and no formatting has to be re-typed.

Two things follow from that:

- **Set those fields to *Long text* in OpenProject.** A field left as single-line *Text*
  has its formatting flattened on purpose, because markdown syntax in a one-line box is
  noise. Change the field's type in OpenProject admin and re-run Reconcile — it upgrades
  itself, with no code change.
- **A round trip loses underline and colour.** Headings, lists, bold, italic, links, quotes
  and code survive in both directions; markdown cannot carry the other two. Everything else
  comes back as it went.

---

## 12. Bulk Update

The Bulk Update tab lets you modify data across multiple pubsets simultaneously without downloading and re-publishing each one individually.

### Who You Are Working As

The top of the Bulk Update and Re-Publish tabs states who is logged in and their role,
taken from the resource pool (the person's **Primary Role** and **Customer ID** in
tbResources, matched by the login email).

| Role | What **Load Pubsets** loads |
|------|-----------------------------|
| **Administrator** (shown in red) | **Every** pubset for the administrator's Customer ID, whoever owns it, plus the administrator's own — so one person can bulk update and re-publish for the whole customer |
| Anyone else | Only the pubsets you own |

Only pubsets of the product you are logged in to are loaded (see *Pubsets Are by Product* in section 5).

The **Published Since** date narrows either list. Each loaded pubset shows its owner.
An Administrator's changes are written to each pubset in place — the owner does not change.

### Getting Started

1. Go to the **Bulk Update** tab
2. Choose an **Update Mode** (see modes below)
3. Select the **Target Store** you want to update
4. Optionally set a **Published Since** date to filter which pubsets are shown
5. Click **Load Pubsets** to fetch your available pubsets from the cloud
6. Check the boxes next to the pubsets you want to update (or use Select All)
7. Configure the mode-specific options (see below)
8. Click **Apply Bulk Update**
9. Confirm the operation in the dialog

---

### Mode 1: Complete Replacement (JSON File)

**Use case**: Replace the entire contents of a store with data from a prepared JSON file.

**Steps**:
1. Select **Complete Replacement (JSON file)** mode
2. Choose the target store from the dropdown
3. Click **Load Pubsets** and select which pubsets to update
4. Upload a JSON file containing the replacement data
5. The preview shows: file name, size, and record count
6. Click **Apply Bulk Update** and confirm

**JSON file format**:
```json
[
  { "tbID": "A001", "tbName": "Task One", "tbWork": 40 },
  { "tbID": "A002", "tbName": "Task Two", "tbWork": 80 }
]
```

The file must contain a JSON array of objects. The entire store content on each selected pubset is replaced with this array.

---

### Mode 2: Filter and Set

**Use case**: Find records matching a specific value in a field and change that field to a new value. Ideal for bulk metadata updates like changing status, priority, or category across many pubsets at once.

**Available stores**: tbMetaData and tbResources only.

**Steps**:
1. Select **Filter & Set (no file needed)** mode
2. The **Target Store** defaults to tbMetaData
3. The **Published Since** date defaults to one month ago
4. Click **Load Pubsets** and select which pubsets to update
5. If tbMetaData is selected, a **Set Values by Type** filter appears — choose All Types or a specific type (Portfolio, Project, Sub-Project, Task, Milestone, or Allocation)
6. Select a **Field Name** from the dropdown (populated from your Tags definitions in the local database)
7. Select the current value in **Where Value Equals**
8. Select the replacement value in **Set To New Value**
9. Click **Apply Bulk Update** and confirm

**Example**: Change the priority of all Tasks from "Low" to "Medium" across 5 pubsets:
- Store: tbMetaData | Type filter: Task | Field Name: tbMDPriority | Where Value Equals: Low | Set To New Value: Medium

**How the dropdowns are populated**:

| Dropdown | Data Source |
|----------|------------|
| **Field Name** | Local tbTags store, filtered by prefix (tbMD for tbMetaData, tbRes for tbResources) |
| **Where Value Equals** | Unique values found in the actual pubset data for the selected field. Includes **(Blank)** for empty/null values. Respects the type filter. |
| **Set To New Value** | Tag values from the local tbTags store where tbTagTbInternalName matches the selected field |

---

### Mode 3: Row-Level Patch (CSV File)

**Use case**: Update specific rows identified by their unique ID, changing one or more fields per row.

**Steps**:
1. Select **Row-Level Patch (CSV file)** mode
2. Choose the target store from the dropdown
3. Click **Load Pubsets** and select which pubsets to update
4. Upload a CSV file with your updates
5. The preview shows: file name, size, row count, column names, and a sample row
6. Click **Apply Bulk Update** and confirm

**CSV file format**:
```
tbMDID,tbMDStatus,tbMDPriority
A001,Complete,High
A002,In Progress,Medium
A003,Not Started,Low
```

**Rules**:
- The first column must be the store's unique key (tbID for tbTimebars, tbMDID for tbMetaData, tbResID for tbResources, etc.)
- Only the fields listed in the CSV are changed; all other fields on the record are preserved
- Rows in the pubset that don't match any CSV key are left unchanged

---

### Bulk Update Results

After execution, a results table appears:

| Column | Content |
|--------|---------|
| **Pubset Name** | Name of the pubset |
| **ID** | Strapi record ID |
| **Status** | success or failed |
| **Detail** | "Replaced" (Mode 1), "X rows matched" (Mode 2), "X rows patched" (Mode 3), or error message |

- Green background: all pubsets succeeded
- Red background: one or more pubsets failed (check Detail column for error)

---

## 13. Re-Publish with Scheduling Engine

The Re-Publish feature downloads pubsets from the cloud, runs the PM scheduling engine to recalculate all derived data (dates, hours, costs, percent complete, rollups, resource demand), then publishes the refreshed data back to the cloud.

### When to Use

- After a bulk update that changed fields affecting calculations (e.g. status, work hours, dates)
- To refresh derived data across many pubsets without manually opening each one
- When the scheduling engine or rollup logic has been updated and you want all pubsets recalculated

### Steps

1. Go to the **Re-Publish** tab
2. Optionally set a **Published Since** date filter
3. Click **Load Pubsets** — an Administrator gets every pubset for their Customer ID (see *Who You Are Working As* in section 12)
4. Select the pubsets you want to re-publish (checkboxes or Select All)
5. Choose which calculation steps to run (all checked by default):
   - **Scheduling Engine** — recalculates dates, hours, costs, and percent complete for allocations
   - **Rollups & Hierarchy** — rolls up costs and hours from children to parents, rebuilds L1–L5 hierarchy names, regenerates the tbMdJoined table
   - **Resource Calculations** — regenerates weekly and monthly resource demand data (tbResCalcs2, tbResCalcsUsage)
6. Click **Execute Re-Publish**
7. Confirm the operation in the dialog
8. Watch the progress log as each pubset is processed

### The 5-Step Pipeline (per pubset)

| Step | Operation | Description |
|------|-----------|-------------|
| **1** | Download to IDB | Fetches the pubset from cloud and loads all stores into local IndexedDB |
| **2** | Scheduling Engine | Runs `calcCostWorkTBCB()` on allocations to recalculate dates, hours, costs, and percent complete |
| **3** | Rollups & Hierarchy | Runs `performFullSystemUpdate()` to roll up values through the hierarchy and rebuild joined tables |
| **4** | Resource Calculations | Runs `createUnifiedWeeklyUsageData()` to regenerate weekly/monthly resource demand splits |
| **5** | Publish Back | Runs `publishToTimebarsCloud()` to upload all stores, then updates RBAC and enterprise metadata |

Steps 2, 3, and 4 can be individually enabled or disabled via the checkboxes.

### Progress Log

A dark terminal-style log panel shows timestamped entries as each step executes:

```
[14:23:45] --- Starting pubset: Project Q4 (ID: 123) ---
[14:23:46] Step 1: Downloading pubset data to IndexedDB...
[14:23:48] Step 1 complete: Data loaded into IDB
[14:23:50] Step 2: Running scheduling engine on allocations...
[14:23:53] Step 2 complete: Scheduling engine finished
[14:23:54] Step 3: Running rollups, hierarchy, and joined table rebuild...
[14:23:56] Step 3 complete: Rollups and hierarchy rebuilt
[14:23:57] Step 4: Regenerating resource calculations...
[14:23:59] Step 4 complete: Resource calculations regenerated
[14:24:00] Step 5: Publishing all stores back to cloud...
[14:24:04] Step 5b: Updating RBAC and enterprise metadata...
[14:24:05] Pubset "Project Q4" re-published successfully!
```

- **Blue text**: Start/end markers | **Green text**: Successful step | **Orange text**: Warnings | **Gray text**: Skipped steps | **Red text**: Fatal errors

### Processing Notes

- Pubsets are processed **one at a time** (sequential) to avoid database conflicts
- Typical time per pubset: 20–25 seconds with all calculation options enabled
- Your local IndexedDB will contain the data from the last processed pubset when complete
- Toast notifications confirm each pubset as it completes

---

## 14. Project Trends

Project trends keep a dated copy (a **snapshot**) of a pubset each time you publish it, so you can see how a project changed from one report date to the next: dates, hours, cost, percent complete, health and the rest. You download the snapshots from Timebars Cloud as one Excel workbook.

Trends are an optional feature that your administrator turns on for the whole installation. When it is off, the **Trend** column, the capture popup and the **Trends** page do not appear.

### Project Numbers: the Key of a Project's History

A project's trend history follows its **Project Number** (the Project Number field on the Project form, the number your project office gives it, for example *PNX001*), not the pubset. Pubset names change as you publish, and a project can be published through another pubset; as long as its Project Number stays the same, its history carries on. This works the same in Agilebars, Timebars and Costbars, whether a pubset holds one project or several.

- Every Project in a pubset with Trend ticked needs **its own** Project Number. If a Project has none, or two Projects share one, **Publish stops** and a message names the Projects to fix. Nothing is published until they are fixed.
- Numbers are compared without spaces at the ends and in capitals: *pnx001* and *PNX001* are the same project.
- Once Trend is ticked, the Project Number is **locked**: read-only on the Project form and in the grids, with a note saying why. **Project Numbers** (a link in the Trend column header) lists the locked numbers; an **Administrator** can unlock one to fix a mistake. The history captured so far stays under the old number.
- Your company is told apart from every other one behind the scenes (by its Customer ID), so you never need to type it.

### The Project Finish Milestone

Every Project you trend also needs a **Project Finish milestone**: a milestone (L4) anywhere under the Project whose name holds *Finish* and *Project* (or *Proj*) or *Contract* (or *Cont*), in any order, for example *Project Finish*, *Contract Finish*, *Project Finish Milestone* or *Proj Finish MS Cont*. A new Project in Timebars or Costbars gets one by itself; [how it moves](Common_03_Data_Model_and_Scheduling_Engine_Guide.md#the-project-finish-milestone-and-work-past-the-projects-finish). Its date may be before, on or after the finish of the Project bar. **Include it in the baseline** (baseline the Project after adding it).

- If a Project has no such milestone, or it is not in the active baseline (BL01), **Publish stops** and the message says what to add. Nothing is published until it is fixed.
- The milestone must be **under the Project**: drop it on the Project (L2) or a Sub-Project (L3) bar. If the message says a milestone is not under any Project, drag it onto its Project bar, then baseline the Project again.
- The milestone is not locked: move it like any other milestone as the plan changes. Each snapshot keeps its date, its baseline date and how many work days it has slipped.
- If several milestones match, the latest one counts. The capture popup shows its date and counts any bars that finish after it, for your information.
- It is the Project's finish everywhere: the **Earned Value** report plans to its baseline date and shows its current date as the forecast finish, and **Critical Path Analysis** (in the app, Report Menu → Project) measures float against it and walks the longest path back from it. Without it, both use the Project bar's finish and show a warning.

### Turning Capture On for a Pubset

1. Open the **Pubsets** tab of the Publishing page
2. Tick the **Trend** box on the row of each pubset you want to follow

The tick is saved on the pubset itself, so it follows the pubset to any computer and any user who publishes it. Ticking it locks the Project Numbers of the workbook you have open.

### Capturing a Snapshot

After you **Publish** a pubset with Trend ticked, a popup asks **Capture a trend snapshot?** It lists each Project with its Project Number and the date of its Project Finish milestone.

- A **yellow** row means that number was trended before under another project name (for example a copied project that kept its number). Tick **Yes, the yellow rows are the same projects as before** to capture, or Skip and fix the number.

- **Include L5 allocations**: tick it to keep allocation rows in the snapshot. The pubset remembers your last choice.
- **Label** (optional): a name such as *November month end*.
- **Capture** saves the snapshot; **Skip** (or Esc) saves nothing.

A message confirms the Project Numbers and how many bars were captured. Rules:

- The snapshot is taken against the **report date** (status date) of the published data, not today's date.
- **The report date only moves forward.** If a Project already has a snapshot with a later report date, its row turns red, **Capture** stays off and the popup says why: each snapshot is a point in time, and an earlier one would break the Earned Value line and the history. Set the report date back to that date or later, publish and capture again. If the later snapshot was wrong, delete it on the Trends page first (archived and deleted snapshots do not count). The Publish itself is never stopped by this.
- One snapshot is kept per pubset per report date. Capturing again on the same report date **replaces** the earlier snapshot, unless that one has a label: labelled snapshots are always kept.
- **Re-Publish** and **Bulk Update** never capture a snapshot. Only an ordinary Publish does.
- Risks, issues and change requests are left out of the bar rows.
- Only the pubset ID, report date, L5 choice and label leave the app. Timebars Cloud reads the published pubset itself.

### Downloading Trends to Excel

1. Sign in to **Timebars Cloud** and choose **Trends → Snapshots & Excel** in the top menu
2. Pick a **Project** (shown as *PNX001 · Office Move*), or all of them, and if you like a date range. A Project shows its snapshots from every pubset it was published through
3. Tick the snapshots you want (all are ticked to start)
4. Click **Download Excel**

What you see depends on your role:

| Role | Snapshots you can download |
|------|----------------------------|
| **Administrator** or **Project Manager** | Every pubset of your company (your Customer ID) |
| Any other user | Pubsets you own |

Nobody ever sees another company's snapshots.

### What Is in the Workbook

| Sheet | One row per | Holds |
|-------|-------------|-------|
| **About** | column | What each column means and where it comes from |
| **Bar history** | bar, per snapshot | Hierarchy ID, type, parent bar, project, owner, dates, hours, cost, percent complete, baseline and variances, health scores |
| **Project history** | project, per snapshot | The project's totals plus project fields such as project manager, executive sponsor, product, the scoring numbers, bar counts and the Project Finish milestone (date, baseline date, slip in work days, bars finishing after it) |
| **Metadata** | bar, per snapshot | Every metadata field, one column each (many columns stay empty, so the layout is the same every time) |
| **Snapshots** | snapshot | Project Numbers, pubset, report date, label, who captured it and when, bar count, and `snapshot_state` (live, or archived) |

With one Project picked, the sheets hold only that Project's rows. Each row starts with `report_date` and `project_number` and carries key columns (`snapshot_key`, `bar_key`, `pubset_key`) so you can build pivot tables, charts or Power BI / Excel data models across report dates. A bar keeps the same `tb_id` in every snapshot.

> **Tip:** to see a project's trend, filter **Project history** on one `project_number` and chart a column such as percent complete or forecast cost against `report_date`.

### Archive, Delete and the Recycle Bin

The Trends page has three tabs: **Snapshots**, **Archive** and **Recycle bin**.

- **Archive**: tick snapshots on the Snapshots tab and click **Archive**. They move to the Archive tab and stay there until someone restores them.
- **Delete**: tick snapshots and click **Delete**. They move to the **Recycle bin** and can be restored for **7 days**.
- **Restore**: on the Archive or Recycle bin tab, tick and click **Restore**. A snapshot cannot come back if the pubset already has another snapshot of the same report date and label; delete or archive that one first.
- **Empty recycle bin** removes for good only the snapshots deleted more than 7 days ago. Nothing is removed on a timer: only this button does it, and it asks first.

Who may archive, delete and restore a snapshot:

| Who | Which snapshots |
|-----|-----------------|
| The person who captured it | Their own captures |
| The pubset's owner | Snapshots of their pubsets |
| An **Administrator** | Every snapshot of their company |
| Timebars Ltd. staff (`GLOBAL_ADMIN`) | Any company, one at a time; they can also empty the recycle bin of every company at once (still only snapshots deleted more than 7 days ago) |

Everyone else sees the Archive and Recycle bin tabs of their company read only.

> **Warning: don't take snapshots out of a running Project.** Each snapshot is one point on the Project's Earned Value chart and one row of its history in Excel. Taking one out of the middle leaves a gap: the chart joins the points on either side, so the curves look smoother than what really happened, and the SPI / CPI trend loses that report date. Archive or delete only a snapshot that is wrong (for example captured with the wrong report date) or when the Project is closed. The confirm dialog shows, for each Project, whether you are taking out its latest point or one from the middle of its history.

Archived and deleted snapshots are left out of the **Earned Value** report, which then shows a note such as *1 snapshot of this Project is in the recycle bin*. They are also left out of the Excel download, unless you tick **Include archived** next to **Download Excel** (archived only; the recycle bin is never included).

### Earned Value Report

**Timebars Cloud → Trends → Earned Value** shows how one Project is doing against its baseline across its snapshots, by the Earned Value rules (ANSI/PMI 19-006, EIA-748, ISO 21508), with the finish forecast by Earned Schedule.

1. Pick a Project by its Project Number (any pubset it came through)
2. Switch between **Hours** and **Cost** if your product offers both

Your licence decides the product: **Timebars** opens in Hours with a Cost switch, **Costbars** in Cost with an Hours switch, **Agilebars** shows Hours only. With more than one licence, the product of the pubset it was published through is used when you hold it. The same who-sees-what rule as the Excel download applies, and nothing ever mixes organisations.

#### What you see

- **Summary**: for example *3 work days behind (SPI(t) 0.80). Projected finish 06-Feb-2026 against baseline 30-Jan-2026. Forecast hours 13% over budget.* After a baseline change it adds *Re-baselined 1 time (latest 28-Jan-2026): BAC +120 h, finish +10 work days.* SPI, SPI(t) and CPI get the usual Green / Yellow / Red: **Green** 0.95 and over, **Yellow** 0.90 to 0.95, **Red** under 0.90.
- **S curve**: PV (planned value, the solid blue curve), EV (earned value) and AC (actual) at each report date, BAC as a dashed step line, and lines for the **Report Date**, the **Project Finish milestone** in the baseline (the planned finish, where PV reaches BAC) and today (its current date), and the projected finish (Earned Schedule). These dates set the length of the chart. A Project with no baselined Project Finish milestone uses the Project bar's baseline and forecast finish instead, and the report says so in a yellow note. Hover over any label for what it means.
- **Earlier baselines** (after a baseline change): each earlier plan's PV curve dashed and grey, drawn up to the day it was replaced, and an orange **⚑ Re-baselined** flag at each change. Hover over the flag for when, who, the note, and BAC and finish before and after. The **Show earlier baselines** tick hides the grey curves.
- **Baseline history**: every baseline the Project has had (BL01 in effect, BL02 and up earlier) with when it was set, by whom, its note, its finish and its BAC.
- **Table**: one row per report date with the Baseline set date, BAC and BAC change, PV, EV, AC, SV, SPI, CV, CPI, ES date, SV(t) in work days, SPI(t), projected finish, app forecast finish, baseline finish and finish change, EAC, VAC, TCPI, % planned and % earned. A row where the baseline changed is marked **⚑ re-baselined**. Hover over a heading for its meaning.
- **Download Excel**: the table, coloured the same way, a Baselines sheet (the history and the changes) and an About sheet.
- The date the report was run is shown at the top right.

**The Report Date** is the status date the pubset had when the snapshot was captured (the Report Date you set in the app, `apStatusDate`). Every figure is measured as of that date, not today. There is no "today" point: publish and capture again to add one.

#### How the figures are made

| Figure | Where it comes from |
|--------|---------------------|
| **BAC** (budget at completion) | The Project's own baseline hours or cost: its active baseline (BL01) when the snapshot was captured |
| **EV** (earned value) | BAC x the Project's % complete |
| **AC** (actual) | The Project's actual hours or cost |
| **PV** (planned value) | The PV curve at the report date, counted the way the app's scheduling engine counts progress: a bar that crosses the report date has done that day, a bar that starts on the report date has not started yet. So a project updated exactly on plan shows PV = EV. |
| **The PV curve (the "S")** | The baselines of the bars below the Project (the lowest ones, usually Tasks), each spread evenly over its own baseline work days (Monday to Friday; a bar on a weekend only counts on the next Monday) and added up. The curve is then scaled so it runs from the Project's baseline start to its baseline finish and ends exactly at BAC. If no bar below the Project has a baseline, it is a straight line. |

The Project's figures are the ones the app rolls up from its tasks and allocations, so the report matches what you see in Timebars. The bars below only give the curve its shape: a project that plans most of its work early has a curve that rises early.

Good to know:

- The Project's **% complete** is its actual hours over its forecast hours (the app's rollup). Adding hours to the forecast lowers % complete, and so EV.
- **Actual hours and cost** are calculated by the scheduling engine from where the report date falls on each bar, not booked from timesheets. CPI therefore compares the forecast with the baseline.
- **Work days** are Monday to Friday.
- The Project needs a baseline (BL01). Without one the report says so. Bars below the Project that have no baseline (for example, added after it was taken) are listed under the table; they do not shape the curve.

| Term | Meaning |
|------|---------|
| **SV, SPI** | Schedule variance EV - PV, schedule index EV / PV |
| **CV, CPI** | Cost variance EV - AC, cost index EV / AC |
| **ES** | Earned schedule: the date by which the plan expected the work earned so far |
| **SV(t), SPI(t)** | SV(t) = ES - time spent, in work days (negative = behind); SPI(t) = ES / time spent |
| **Projected finish** | Baseline start + planned duration / SPI(t), in work days |
| **EAC, VAC, TCPI** | Estimate at completion BAC / CPI; variance at completion BAC - EAC; to-complete index (BAC - EV) / (BAC - AC) |

#### Baseline changes

A formal change (for example an approved change request) can move the Project's finish and its hours or cost. In the app you take a new baseline with **Set Baseline** and **Replace**: the new one becomes BL01 and the old one is kept as BL02 (then BL03, BL04...), with when it was set, by whom and your note. Write the reason in the note: it shows on the report.

The report follows the Earned Value rule: **each report date is measured against the baseline in effect on that date**, and earlier report dates are never recalculated. So with three captures on the first baseline, a change, then more captures:

- the first three rows keep the old BAC, PV and finish; the rows after the change use the new ones;
- BAC steps up or down at the change; the grey dashed curve is the old plan, the solid curve the new one;
- the **⚑ Re-baselined** flag sits on the day the new baseline was set. For snapshots captured before the baseline history was kept (layout 2), the change is placed at the first report date that has the new baseline, and its hover says "between" the two report dates;
- a baseline set and replaced again between two captures still shows, as a flag and in the Baseline history, from the history the app keeps.

#### How to read it

- **Start with the summary**: days behind or ahead, the projected finish against the baseline finish, and the budget forecast.
- **EV below PV** means less work done than planned by the Report Date. The horizontal gap, in days, is SV(t); the projected finish moves out by about the same share.
- **AC above EV** means the work done is forecast to take or cost more than its baseline: CPI under 1.
- **A step in BAC with a ⚑ flag** is an approved baseline change. Points before it are measured against the old plan, points after it against the new one. A jump in SPI or CPI at a flag comes from the new plan, not a sudden recovery: compare the projected finish and EAC with the earlier rows to see the real change.
- **Projected finish vs app forecast finish**: the first comes from the pace achieved so far (Earned Schedule); the second from the schedule as planned in the app. A big gap means the plan assumes a faster pace than achieved so far.


### Snapshot allowance and the Usage page

Trend Publishing comes with an allowance of snapshots per seat, shared by your organisation (100 per seat with a
Standard edition, 250 with Enterprise, unless your contract says otherwise). Live and archived snapshots count; the
recycle bin does not. The capture popup tells you how many are left, and warns at 80 %. When none are left a capture is
refused until you free up space.

To free up space, open **Usage** in Timebars Cloud (account menu, top right). **Free up snapshots** lists your oldest
snapshots: tick the ones you no longer need and move them to the recycle bin. They stop counting at once and can be
restored for 7 days. Archived snapshots are deleted on the Trends page, Archive tab. Need more room? Contact us.

The Usage page also shows your organisation's AI credits, text messages, and emails and Pushover messages for the
month (they start again on the 1st). Administrators and Project Managers see who used what.

---

## 15. Support Resources

### Knowledge Base
- Browse articles at www.timebars.com/knowledgebase
- Search for specific topics or error messages
- View step-by-step tutorials and videos

### Customer Support
- **Email**: jcox@tbcox.com
- **Support Tickets**: www.timebars.com/support
- **Response Time**: 24–48 hours (varies by subscription level)
- **Phone**: (613) 255-5374

### Feature Requests
- Email: jcox@tbcox.com with a detailed description and use case
- All requests are reviewed for the product roadmap

---

## 16. Quick Reference

### Publishing Workflow

```
1. Log in to client app (gold icon, top right)
2. Main Menu > Publish
3. Cloud Login (email + password)
4. PubSets are created (or topped up) for you on each cloud login
5. Click Publish next to blue PubSet (Dashboard PubSet)
6. View Dashboard button or www.timebars.com/dashboard
```

### Cross-Device Workflow

```
Device A:
1. Make changes
2. Main Menu > Publish → Publish (to save to cloud)

Device B:
1. Main Menu > Publish → Download (to get latest from cloud)
2. Make changes
3. Main Menu > Publish → Publish (to save changes back)

Device A:
1. Main Menu > Publish → Download (to get Device B's changes)
```

### Troubleshooting Quick Reference

| Problem | Solution |
|---------|----------|
| Cannot log in to cloud | Check email/password; verify subscription at www.timebars.com/login |
| Publishing hangs | Wait 10+ seconds; check browser console for errors |
| Data not in dashboard | Ensure you published to the **active** pubset (blue highlight) |
| Re-Hydrate fails | Check "Last Published" date on pubset — if empty, pubset has no data |
| "No pubsets found" (Bulk Update) | Adjust or clear the Published Since date filter |
| A pubset is missing from the list | It belongs to another product, or has no product tag — see *Pubsets Are by Product* in section 5 |
| Publish, Bulk Update or OpenProject does nothing and a red message appears | The license is past its grace period — renew on My Orders (section 9) |
| Field Name dropdown empty (Bulk Update) | Ensure local tbTags store has definitions with matching tbTagTbInternalName prefix |
| Pubset is empty (Re-Publish) | Pubset has been cleared — publish data to it first |
| OpenProject run does nothing | Run **Test Connection** first; check the OpenProject URL field (`apOpUrl`) |
| A field is empty in OpenProject | Check `Sync Yes/No` on its Schema row, then `opFieldComparison.csv` for a label mismatch |
| A picklist value will not sync | It has no option id — see `opRemainingWork.csv`, add it in OpenProject admin, then Reconcile |
| A2 or B2 refuses to run | The project's sync master is the other side. Use the other button, or change the master on the project |
| Reconciled ids disappear after an import | The two workbook CSVs were not pasted back into the Schema and Tags sheets |
| Project status in OpenProject looks wrong | It comes from the project's Health, not Timebar Status — see the table in section 11.5 |

---

*Cloud Publishing and Bulk Operations Guide v2.2 — Timebars Ltd.*
