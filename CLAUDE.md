# CLAUDE.md — AI Assistant Guide

> **Project**: Timebars Ltd. Help Assistant (`helpapp`)
> **Version**: 1.0.0
> **Framework**: Next.js 14 (App Router)
> **Deployed At**: `help.timebars.com`
> **Parent Repo**: Extracted from `tbwww` (the main Timebars marketing/customer portal)

This document provides guidance for AI assistants working with the helpapp codebase.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Codebase Structure](#codebase-structure)
4. [Development Setup](#development-setup)
5. [AI Backend Integration](#ai-backend-integration)
6. [Documentation System](#documentation-system)
7. [Styling Conventions](#styling-conventions)
8. [Component Patterns](#component-patterns)
9. [Deployment](#deployment)
10. [Best Practices & Conventions](#best-practices--conventions)

---

## Project Overview

### What This Application Does

`helpapp` is a **standalone, public AI-powered help assistant** for Timebars Ltd.'s three project management products:

- **Timebars** (TB): Resource scheduler for project management
- **Agilebars** (AB): Sprint scheduler for agile teams
- **Costbars** (CB): Project portfolio management tool

Users pick a product, select relevant documentation, and ask questions in natural language. The AI answers **only from the selected documentation** (RAG pattern) — it never fabricates information.

### Key Design Decisions

- **No authentication**: Fully public. Accessible to prospective customers, new users, and existing customers alike.
- **No database**: All documentation is static markdown files in `/public/docsHelp/` (this repo is their master). Chat history is ephemeral (localStorage only, per session).
- **Dual AI backend**: Supports Google Gemini (cloud) or Ollama (local LLM) — switchable per request.
- **Documentation-grounded**: The system prompt explicitly instructs the model to answer only from provided docs and say so if the answer isn't there.

### Application Architecture

```
User Browser
     │
     ▼
Next.js 14 App (Port 3002)
     │
     ├── /app/page.jsx              → Homepage (renders HelpChatPanel)
     ├── /app/api/chat/route.js     → POST endpoint: routes to Gemini or Ollama
     │
     ├── HelpChatPanel.jsx          → All UI logic: product tabs, doc picker, chat
     │
     └── /public/docsHelp/*.md      → static markdown help files (master copy, maintained here)
              │
              ├── Fetched client-side on demand (per-doc cache, 1-hour TTL)
              └── Sent as context in POST body to /api/chat
                           │
                           ├── Gemini 1.5 Flash (cloud, GEMINI_API_KEY)
                           └── Ollama llama3.2 (local, OLLAMA_HOST)
```

---

## Technology Stack

### Core

- **Next.js**: 14.2.12 (App Router, React Server Components)
- **React**: 18.x

### UI & Styling

- **Tailwind CSS**: 3.4.1
- **@tailwindcss/typography**: For prose/markdown rendering
- **tailwindcss-animate**: Animation utilities
- **shadcn/ui**: Component library (Radix UI primitives)
- **Lucide React**: Icons

### Content Processing

- **marked**: 15.0.7 (Markdown → HTML)
- **dompurify**: 3.2.4 (HTML sanitisation before `dangerouslySetInnerHTML`)

### Utilities

- **clsx** + **tailwind-merge**: Class merging via `cn()` helper in `/lib/utils.js`

### AI Providers

- **Google Gemini API**: `gemini-1.5-flash` via REST
- **Ollama**: Local LLM server via HTTP (`/api/chat`)

---

## Codebase Structure

```
helpapp/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.js          # POST /api/chat — AI proxy endpoint
│   ├── globals.css               # Tailwind directives + CSS variables
│   ├── layout.jsx                # Root layout (Poppins font, dark mode support)
│   └── page.jsx                  # Homepage — renders HelpChatPanel
├── components/
│   ├── HelpChatPanel.jsx         # Main component (~800 lines) — all UI logic
│   └── ui/                       # shadcn/ui primitives
│       ├── badge.jsx
│       ├── button.jsx
│       ├── card.jsx
│       ├── scroll-area.jsx
│       ├── tabs.jsx
│       └── textarea.jsx
├── config/
│   └── ai.js                     # Gemini model name + Ollama host/model/timeouts
├── lib/
│   └── utils.js                  # cn() helper only
├── public/
│   └── docsHelp/                 # help files - the master copy (see Documentation System)
│       ├── Timebars_User_Guide.md
│       ├── Agilebars_User_Guide.md
│       ├── Costbars_User_Guide.md
│       ├── Common_*.md           # Shared docs (used by all three products)
│       └── [product-specific docs]
├── jsconfig.json                 # Path alias: @/ → project root
├── next.config.mjs               # Minimal (no special config needed)
├── package.json
└── tailwind.config.js
```

### Key File Locations

| Purpose | Location |
|---------|----------|
| AI proxy endpoint | `/app/api/chat/route.js` |
| All UI logic | `/components/HelpChatPanel.jsx` |
| AI provider config | `/config/ai.js` |
| Documentation files | `/public/docsHelp/*.md` |
| Tailwind theme | `/tailwind.config.js` |
| Global styles | `/app/globals.css` |
| UI primitives | `/components/ui/*` |

---

## Development Setup

### Prerequisites

- **Node.js**: 18+
- **npm**: Comes with Node.js
- **Gemini API key** (optional — only needed if using cloud AI)
- **Ollama** running locally (optional — only needed if using local AI)

### Environment Variables

Create a `.env.local` file in the project root:

```bash
# Required for cloud AI (Google Gemini)
GEMINI_API_KEY=your_gemini_api_key_here

# No other env vars needed — Ollama host is configured in /config/ai.js
```

If you only use Ollama (local AI), no `.env.local` is needed — just configure the host in `/config/ai.js`.

### Installation & Running

```bash
# Install dependencies
npm install

# Start development server (port 3002)
npm run dev

# Build for production
npm run build

# Start production server (port 3002)
npm start

# Run linter
npm run lint
```

### Port Configuration

- **Development & Production**: Port `3002` (set in `package.json` scripts)
- This was chosen to avoid conflicts with the parent `tbwww` app (port 3001)

### Path Aliases

`@/` resolves to the project root (configured in `jsconfig.json`):

```javascript
import { cn } from '@/lib/utils'
import { AI_CONFIG } from '@/config/ai'
import HelpChatPanel from '@/components/HelpChatPanel'
```

---

## AI Backend Integration

### Overview

The chat endpoint at `/app/api/chat/route.js` is a thin proxy that:
1. Receives `{ userQuestion, productCode, docsContext, useLocalAI }` from the client
2. Builds a product-specific system prompt
3. Routes to Gemini (cloud) or Ollama (local)
4. Returns `{ success: true, answer }` or `{ success: false, error }`

### System Prompt

```
You are a helpful support assistant for {Product}, a project management application by Timebars Ltd.
Answer the user's question using ONLY the documentation provided below.
If the answer is not in the documentation, say so clearly — do not make up information.
Format your answers using markdown where helpful (bullet points, bold, code blocks).
Be concise but complete.
```

Documentation is appended inline between `=== DOCUMENTATION ===` delimiters.

### Gemini (Cloud)

- **Model**: `gemini-1.5-flash` (configured in `/config/ai.js`)
- **Temperature**: 0.2 (deterministic, factual)
- **Max tokens**: 2048
- **API key**: Read from `process.env.GEMINI_API_KEY` at runtime
- No document trimming — Gemini handles large contexts natively

### Ollama (Local)

- **Host**: Configured in `/config/ai.js` (`OLLAMA_HOST`, default `http://10.0.0.152:11434`)
- **Model**: `llama3.2` (configurable in `/config/ai.js`)
- **Context window**: 4096 tokens (`num_ctx` — raise to 8192 for 16GB+ RAM)
- **Docs trimming**: Docs are trimmed to 8000 chars before sending to fit the context window
- **Timeout**: 120 seconds (local models can be slow)
- **Toggle**: The `useLocalAI` boolean in the request body switches backends

### Changing AI Configuration

Edit `/config/ai.js` to:
- Switch Gemini model version
- Change Ollama host, model, context window, or timeout

```javascript
export const AI_CONFIG = {
  gemini: {
    model: 'gemini-1.5-flash',       // Change model here
  },
  ollama: {
    host:         'http://10.0.0.152:11434',  // Ollama server address
    model:        'llama3.2',                  // Local model name
    num_ctx:      4096,                        // Context window tokens
    maxDocsChars: 8000,                        // Doc trim limit
    timeoutMs:    120000,                      // Request timeout (ms)
  },
}
```

---

## Documentation System

### Location and ownership

**helpapp is the master of the help files** (`public/docsHelp/*.md`). Write and change help content here
and nowhere else. tbwww and tbrunp no longer hold copies. Marketing articles (`docsOther`) live only in
tbwww; do not add them here.
(The old copies in tbwww `public/docsHelp/` and tbrunp `docsHelp/` are being removed; until then they are stale.)

| What | Where |
|---|---|
| Guides (markdown) | `public/docsHelp/*.md` |
| Images used by the guides | `public/images/help/` (link them as `/images/help/...`) |
| Complete Reference Guide PDFs, client master spreadsheets | `public/pdf/`, `public/spreadsheets/` |
| Registry = table of contents | `lib/help/helpDocs.js` |
| `a1 TOC` | generated from the registry: `npm run toc` (never edit by hand) |
| Complete Reference Guides (`*_Complete_Reference_Guide.md`) | generated: `python3 tools/buildCompleteGuides.py`; then `node tools/makeCompleteGuidePdfs.mjs` makes the PDFs |
| Appendix A of the Forms guide (picklists) | made in tbrunp by `tools/buildPicklistReference.py`, pasted in here |

### Links inside the guides

- A link to another guide is **relative**: `[User Interface Guide](Common_02_User_Interface_Guide.md#the-canvas)`.
  Never write `https://www.timebars.com/knowledgebase/helparticles/...` or a help-host address into a guide.
- Anchors follow GitHub's heading rule (`headingSlugger()` in `lib/help/renderGuide.js`).
- Images, PDFs and spreadsheets are site paths: `/images/help/...`, `/pdf/...`, `/spreadsheets/...`.
- Links to marketing pages stay absolute on `https://www.timebars.com/...`.
- `npm run check:help` (also run by `npm run build`) fails on a guide link, anchor, image or registry path that
  does not resolve.

### The registry (`lib/help/helpDocs.js`)

One list for every consumer: the library (`/help`), guide pages (`/help/<slug>`), Ask AI (`/help/ask`), the sitemap
and `a1 TOC`. `HELP_DOCS` holds the guides (`title`, `category`, `products`, `path`, `priority`), `HELP_DOWNLOADS` the
PDFs and spreadsheets. A guide's slug is its file name in lower case with `_` → `-`
(`fileToSlug()`), the same rule that names its Strapi help-article. `*_Complete_Reference_Guide.md` files are not
guides here (Ask AI would read everything twice); they are offered as PDFs.
Ask by Guide (`HelpChatPanel.jsx`) still has its own list for its doc picker.

### Adding, renaming or deleting a guide

1. Add or change the `.md` file in `public/docsHelp/`.
2. Update `HELP_DOCS` in `lib/help/helpDocs.js` (and `HelpChatPanel.jsx` for Ask by Guide).
3. Update tbrunp `scripts/ai/helpDocsLoader.js`: the in-app Ask AI keeps its own copy of the list.
4. `npm run toc`, then `npm run check:help`. Rebuild the Complete Reference Guides if a guide in their recipes changed.

### Doc Fetching (Ask AI, client-side)

- Docs are fetched via `fetch('/docsHelp/filename.md')` from the browser
- Cached in memory with a 1-hour TTL
- Multiple docs are fetched in parallel with `Promise.allSettled` (one failure won't break the rest)
- The concatenated content is sent as `docsContext` in the POST body to `/api/ai/help` (`/api/chat` for Ask by Guide)
- The guide pages read the files on the server (`app/help/[slug]/page.jsx`) and render them with
  `renderGuide()`, which shows any raw HTML as text and keeps only safe URLs, so no DOMPurify is needed there.

---

## Styling Conventions

### Tailwind CSS

Primary styling solution. Use utility classes exclusively — no inline styles.

### Brand Colors

```javascript
tbBlue:   '#2519cc'   // Timebars primary blue
tbBlue2:  '#4286f3'   // Lighter blue accent
tbBrown:  '#5C4033'   // Brown
tbGreen:  '#4fb258'   // Green
tbOrange: '#ffa726'   // Orange
tbGold:   '#F5cf05'   // Gold
```

### Font

**Poppins** (Google Fonts) — loaded in the root layout, mapped to `font-sans` and `font-poppins`.

### Dark Mode

Class-based dark mode (`darkMode: ['class']` in Tailwind config). Use `dark:` variants:

```jsx
<div className="bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
```

### Typography Plugin

`@tailwindcss/typography` is installed for rendering AI markdown responses. Use `prose` classes:

```jsx
<div
  className="prose prose-sm dark:prose-invert max-w-none"
  dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
/>
```

Always sanitise with DOMPurify before `dangerouslySetInnerHTML`.

### shadcn/ui Components

Available in `/components/ui/`:

```jsx
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
```

To add more shadcn/ui components:

```bash
npx shadcn-ui@latest add <component-name>
```

---

## Component Patterns

### HelpChatPanel.jsx

The core component (~800 lines). It is a **client component** (`'use client'`) because it manages extensive state. It handles:

- Product tab switching (TB / AB / CB)
- Doc picker (collapsible, per-product filtered list with select all/none)
- Chat message history (user, assistant, loading, error bubbles)
- Markdown rendering with DOMPurify sanitisation
- Local storage persistence (chat history per product, AI mode preference)
- Copy-to-clipboard for responses
- Keyboard shortcuts (Enter to send, Shift+Enter for newline)
- Error classification (rate limit, missing API key, Ollama timeout, network error)

#### State

```javascript
const [activeProduct, setActiveProduct]       // 'TB' | 'AB' | 'CB'
const [selectedDocKeys, setSelectedDocKeys]   // string[] — checked doc keys
const [messages, setMessages]                 // { role, content, id }[]
const [inputValue, setInputValue]             // textarea content
const [isLoading, setIsLoading]               // fetch in progress
const [useLocalAI, setUseLocalAI]             // Gemini vs Ollama toggle
```

#### Message Roles

| Role | Rendered As |
|------|-------------|
| `user` | Right-aligned bubble |
| `assistant` | Left-aligned bubble with markdown |
| `error` | Red error bubble |
| `loading` | Animated dots |

### Server vs. Client Components

This app is simple: `page.jsx` and `layout.jsx` are Server Components (no directive needed). `HelpChatPanel.jsx` is a Client Component (needs state, effects, browser APIs).

Add `'use client'` only when a component needs hooks, event handlers, or browser APIs.

---

## Deployment

### Container Setup

This app runs in a Docker container at `help.timebars.com`. It is part of the broader Timebars infrastructure but operates independently (no shared database, no shared auth).

### Environment Variables for Production

```bash
# .env.local on the server / passed via Docker env_file
GEMINI_API_KEY=your_production_gemini_key
```

If using Ollama on the production server, update `OLLAMA_HOST` in `/config/ai.js` to point to the correct internal address.

### Dockerfile

`Dockerfile` in the repo: `node:22-alpine`, Next.js standalone output, port 3010, non-root user.

### Deployment (same pattern as every Timebars container)

- Build and push: `./deploy-push-to-hub-secure.sh` → `jimecox807/tbhelpapp:<date tag>` (e.g. `2026.10.12`)
  and `:latest`, using the saved `docker login`. `.dockerignore` keeps every `.env*` out of the image.
- Server files (`docker-compose.yml`, `deploy.sh`) live in the **tbown** package (`templates/tbhelp/` →
  `$TB/tbhelp` on each server). `.env.local` holds this environment's addresses (written by tbown's `apply`),
  `.secrets.env` the keys and passwords (`03-make-passwords.sh`), `.env` only `HELPAPP_TAG=`. Change a value
  through tbown (`apply --force <ENV>` or `secrets.env`), then `./deploy-all.sh`. No rebuild.
- Container `tbhelpapp`, port `127.0.0.1:3010`, Docker network `tbnet` (shared by every Timebars container).

### Pre-Deployment Checklist

- [ ] `GEMINI_API_KEY` is set in the server environment
- [ ] Ollama host in `/config/ai.js` matches server network (if using local AI)
- [ ] `npm run build` completes without errors
- [ ] No ESLint errors (`npm run lint`)
- [ ] `npm run check:help` passes (the build runs it)

---

## Best Practices & Conventions

### File Naming

- **Components**: PascalCase (`HelpChatPanel.jsx`, `DocPicker.jsx`)
- **Pages**: lowercase (`page.jsx`, `layout.jsx`)
- **Utilities/Config**: camelCase (`utils.js`, `ai.js`)

### Import Order

```javascript
// 1. React / Next.js
import { useState, useEffect } from 'react'
import Link from 'next/link'

// 2. Third-party
import { marked } from 'marked'
import DOMPurify from 'dompurify'

// 3. Internal (path aliases)
import { cn } from '@/lib/utils'
import { AI_CONFIG } from '@/config/ai'
import { Button } from '@/components/ui/button'

// 4. Relative
import DocPicker from './DocPicker'
```

### Security

- **Always sanitise** AI-generated markdown before rendering:
  ```javascript
  const html = DOMPurify.sanitize(marked.parse(content))
  <div dangerouslySetInnerHTML={{ __html: html }} />
  ```
- **Never expose** `GEMINI_API_KEY` to the client. It is only read server-side in `/app/api/chat/route.js`.
- The `/api/chat` route validates that `userQuestion` is non-empty before calling any AI provider.

### Extending the App

**Adding a new product**:
1. Add a product code (e.g., `NP`) to `productNames` in `/app/api/chat/route.js`
2. Add a new tab in `HelpChatPanel.jsx`
3. Add relevant docs to `/public/docsHelp/` and register them in `lib/help/helpDocs.js`

**Adding a new AI provider**:
1. Add configuration to `/config/ai.js`
2. Write a new `callProvider()` function in `/app/api/chat/route.js` following the Gemini/Ollama pattern
3. Add a UI toggle in `HelpChatPanel.jsx`

**Upgrading the Gemini model**:
- Change `model` in `/config/ai.js` — no other changes needed.

### Git Commit Conventions

Follow conventional commit format:

```
feat: Add new product tab for Newbars
fix: Handle Ollama timeout error message correctly
docs: Update documentation registry with new user guide
style: Adjust chat bubble padding for mobile
refactor: Extract DocPicker into separate component
chore: Upgrade marked to latest version
```

---

## Common Commands

```bash
# Development
npm run dev           # Start dev server on :3002
npm run build         # Production build
npm start             # Start production server on :3002
npm run lint          # ESLint check

# Cache clearing
rm -rf .next && npm run build

# Docker
docker build -t helpapp:latest .
docker run -p 3002:3002 --env-file .env.local helpapp:latest
docker logs -f helpapp

# Find docs
ls public/docsHelp/

# Search component code
grep -r "HELP_DOCS" --include="*.jsx" --include="*.js"
grep -r "useLocalAI" --include="*.jsx" --include="*.js"
```

---

**Last Updated**: 2025-11-20
**Maintained By**: Development Team

---

## AI routes (`/api/ai/*`)

Route handlers called by the app (tbrunp, `scripts/ai/`, `scripts/aido/`): `do` (AI Do planner, Gemini tool
calling), `rewrite` (AI Do rewriteField), `create-project`, `create-wbs`, `staff-tasks`, `resource-plan`, `bcase`, `help`, `generate` (AI Create
"Project from a document"), `samples` (GET, files in `public/projectArtifacts`), `publish-alert`. Request and
response JSON are shared with the app: do not change them on one side only. Every route's JSON: `lib/ai/contract.md`.

- Every route calls Gemini through `lib/ai/gemini.js` (model, key in the `x-goog-api-key` header, errors, `stream` for
  long JSON) and parses with `lib/ai/json.js`. `do` only plans: the app sends its action list and runs the actions.
- Gone (Jim, 4 Dec 2026): the AI Generator page (`TbGeneratorPanel`, `/api/generate`; its job is the app's AI Create
  "Project from a document"). AI Ask by Guide (`HelpChatPanel`, `/api/chat`, Ollama models in `config/ai.js`) is
  commented out, `/api/chat` answers 410. On-prem / air-gapped AI is a parked todo: do not work on it unasked.

- **Model switch** (6 Dec 2026): `lib/ai/provider.js` `ROUTE_MODELS` picks the model per route **in code** (Jim: no new
  .env variables; `gemini-2.5-flash` for now). `claude-…` ids go to `lib/ai/claude.js` (`@anthropic-ai/sdk`), same result
  shape as `gemini.generate()`. Used by `do` (`lib/ai/doPlan.js`) and `rewrite` (AI Do `rewriteField`).
  AI Do model test (parked todo, Jim 6 Dec 2026): 25 requests in `tests/aido-eval/`, `npm run eval:aido` (real keys,
  real cost), `npm run test:aido-eval` (stubbed, free). `MAX_DO_CHARS` (2000, `lib/ai/prompts/do.js`) caps the request.
- Model `gemini-2.5-flash`. `GEMINI_API_KEY` is read from `process.env` on the server only
  (the tbown package's `secrets.env` → `.secrets.env`, `chmod 600`, never committed, never a `NEXT_PUBLIC_` name).
- `lib/ai/guard.js` runs first on every route: body size cap, per-IP rate limit, Strapi login check
  (`Authorization: Bearer <JWT>` verified against `STRAPI_URL`/users/me; `AI_REQUIRE_LOGIN=false` turns it off).
- The app's nginx proxies `/ai/` to `http://tbhelpapp:3010/api/ai/` over the shared Docker network `tbnet`
  (no CORS needed; `AI_ALLOWED_ORIGINS` only if a browser calls this service directly).
- Test: `npm run build && npm run test:ai` (Gemini and Strapi are stubbed, no key needed).
- Deploy: tbown package, `$TB/tbhelp/deploy.sh` or `$TB/deploy-all.sh` on each server (tag in `.env`, keys in `.secrets.env`). Build and push: `./deploy-push-to-hub-secure.sh`.

## Which repo owns which documents

- `public/docsHelp/` (help) – **master here**. tbwww and tbrunp do not keep copies.
- Marketing and other articles (`docsOther`) – master in **tbwww** `public/docsOther/`. Not copied here.
- tbrunp's in-app Ask AI reads the help files from this container (its nginx proxies `/docsHelp/` over `tbnet`),
  so there is nothing to copy to tbrunp either.

## Timebars Cloud (cloud.timebars.com) — moved from tbwww

helpapp is now the customer "Cloud" site. tbwww keeps marketing, registration and accounts.

| Route | What | Login |
|---|---|---|
| `/` | Public home page about Timebars Cloud | no |
| `/help` | Help library: TB / AB / CB tabs listing the guides and downloads (`components/HelpLibrary.jsx`, `lib/help/helpDocs.js`) | no |
| `/help/<slug>` | One guide, rendered from `public/docsHelp/` (`app/help/[slug]/page.jsx`, `lib/help/renderGuide.js`) | no |
| `/help/ask` | Ask AI: the AI Help Assistant, ported from tbrunp `scripts/ai/askHelp.js` (`components/AskAiHelp.jsx`). `/aitemp` and `/tbgenerator` redirect here | yes |
| `/dashboard/*` | Enterprise Dashboard, copied from tbwww (two nav rows: app nav + `EnterpriseHeader`). Data comes from `lib/crud/dashboardData.js` (active source, or the user's connected pubset). `/personaldashboard` was removed and redirects here | yes |
| `/pubsets` | Redirects to `/dashboard/pubsets` | yes |
| `/admin/*` | Notifications (settings, history, tests) and `/admin/users` (Users, Roles & Seats, Administrator only) | yes |
| `/update-help` | Push `public/docsHelp` into Strapi help-articles: Create / Update per guide, Update All (existing articles only), checkbox to also update title, description, tags and SEO (`app/update-help/`, `/api/help-sync`, `lib/help/strapiSync.js`). Strapi Administrator whose email is in `HELP_EDITORS` | yes |

- **One report list** (Jim, 24 Dec 2026): `lib/reports/reportList.js` holds every dashboard report (menu, name, address, icon, text).
  The menu, All Reports, the breadcrumbs and the licence areas (`lib/license/dashboardAreas.js`: Resource = Timebars and
  Costbars, PPM = Costbars) read it. A report's name in the menu is the first line of its page and tbrun's name for the same
  report; longer text goes on the second line. Add a report there. Tests: `npm run test:areas`, after a build `test:areas:app`.
- **Dossier instead of edit forms** (Jim, 24 Dec 2026): where tbrun opens the Core Form, Cloud opens the Metadata Dossier, and on
  a Project also the Charter Brief: `RowLinks` / `RowID` (`app/dashboard/_components/RowReports.jsx`, page `RowReport.jsx`). An ID
  column of `ReportTable` gets them by itself. Fields come from the pubset's `tbcorereport`, else `lib/reports/coreReportDefault.js`.
- New view-only reports use `components/Dashboard/Tbrun/ReportPage.jsx` (loading, heading, report dates) and `ColumnTable.jsx` (column
  sets of `columnConfig.js`, filters, levels, CSV); rows come from `reportTree()` in `lib/reports/reportRows.js`. Numbers may be text
  with commas ("10,518.80"): read them with `toNumber()`. Cost totals count Projects only, never Portfolio rows too.
- Reports copied from tbrun (Jim, 23 Dec 2026): Weekly Status, Critical Path Analysis. **View only**: Cloud never changes
  project data. Rules are copies of tbrunp files in `lib/reports/` (change both; `npm run test:reports` compares them), parts in
  `components/Dashboard/Tbrun/`. Every project keeps **its own report date** and holidays, shown on the report:
  `lib/reports/reportCalendar.js` `reportGroups(source)` splits the data by pubset (dates from `tbadminpanel`; in a source they
  are kept in `tbdocuments[].report_date` / `holidays`) and repairs `tbPredecessor`, which combining does not prefix.
  After a build: `npm run test:reports:app`.
- Burndown (`lib/reports/burndown.js`) and Supply and Demand (`lib/reports/supplyDemand.js`, replaces Capacity vs Demand and
  Resource Usage Charts; Jim, 23 Dec 2026). The rules are `lib/reports/resourceRules.js`, a copy of tbrunp
  `scripts/reports/resourceRules.js`: both apps show the same numbers. `tests/report-supply-demand.mjs` runs the real tbrunp code next to it.
- Portfolio Detail Report (`lib/reports/portfolioDetail.js`, score cards `portfolioScorecards.js`; replaces the Balanced Scorecard,
  Costbars only). Score cards equal tbrun (`tests/report-portfolio.mjs` runs its code); the financial tables and
  risk levels are `lib/reports/portfolioStatusRules.js`, a copy of tbrunp's file.
- `middleware.js`: `help.`, `dashboard.`, `pubsets.<domain>` 308 to `/help`, `/dashboard`, `/pubsets` on
  `cloud.<domain>`; staging names (`helps.`, `dashboards.`, `pubsetss.`) go to `clouds.<domain>`. On a help host the
  path is kept under `/help` (`help.timebars.com/<slug>` → `/help/<slug>`). Every page except `/`, `/help`,
  `/help/<slug>`, `/auth/*` and static files needs a login. API routes check their own login.
- Auth: `app/auth/auth.js` (NextAuth v5, same Strapi as tbwww). **Own session**, not shared with www: cookie
  names start `tbcloud.`. Register / password reset / profile / orders link to `WWW_URL` (`config/site.js`).
- The Strapi full-access token is `STRAPI_ADMIN_TOKEN`, server only. Writes that need it are server actions
  (`app/dashboard/_actions/sources.js`, `app/admin/users/_actions.js`) that check the caller's role in Strapi first.
  Never import it into a client component and never give it a `NEXT_PUBLIC_` name.
- Public URLs: `config/site.js` (same names as tbwww). Defaults in code are Timebars Ltd.'s addresses; each server
  sets its own at run time in `.env.local` (`CLOUD_API_URL`, `CLOUD_WWW_URL`, `CLOUD_HELP_URL`, `NEXTAUTH_URL`, `RUN_URL_AB/TB/CB`).
  `CLOUD_HELP_URL` (`HELP_URL`) is the help host the guide links point at when `/update-help` writes them into Strapi:
  `https://help.timebars.com` in production, `https://helps.timebars.com` in staging.
  Only `.env.example` and `.env.local` exist — no `NEXT_PUBLIC_` values, nothing built into the image.
- Help editors: `lib/help/editors.js` `checkHelpEditor()` lets a user through only when the email is in `HELP_EDITORS`
  (comma list in `.env.local`) **and** the Strapi users row has `primary_role` Administrator. No email is hardcoded
  anywhere; tbwww `/update-articles` uses the same rule. Test: `npm run build && npm run test:help` (Strapi stubbed).
- Nav: Home and the Help menu show signed out. Help = Help Library, Ask AI (`/help/ask`, login), Contact Us and Visit Timebars Ltd. (the last two on `WWW_URL`; there is no Assistance menu). Notification cron: `send-notification.sh`.

## Expired licenses (Jim, 4 Nov 2026)

- Rule: `lib/license/expiry.js` (same file in tbrunp `scripts/tbLicenseExpiry.js` and tbwww `lib/licenseExpiry.js`;
  change all three). Good to the end of the `expires_on` day, then 7 days of grace, then expired.
- `expires_on` dates (Jim, 6 Dec 2026): written as `03-Dec-2026` (`formatLicenseDate`). `parseExpiresOn` reads
  them by hand, never with `new Date(text)`: 3Dec2026, 3 Dec 2026, 3-Dec-2026, 29 November 2027, Dec 3, 2026, 2026-12-03.
- `getLicenseTier()` skips orders past grace, so an expired Tier 3 loses the Enterprise pages on the next page load.
- At sign-in (`app/auth/auth.js` jwt callback → `lib/license/signInLicense.js`, rules in `signInRules.js`): orders
  past grace are set inactive with the user's own JWT, `token.license` keeps the notices. `middleware.js` sends the
  user to `WWW_URL/sales/myorders?notice=expired` once per sign-in (cookie `tbcloud.license-notice`), only when their
  own order just expired and no live license is left. Expired users can still use the Cloud and download pubsets.
- Team members with no orders follow their company: the Administrators of the same customer id (read with
  `STRAPI_ADMIN_TOKEN`). They get "Your company's license expired, contact your administrator", no redirect.
- The Strapi field is `tb_status` on orders (`paid` / `unpaid`) and help-articles (renamed from `status`, a name Strapi 5
  reserves; Jim, 7 Dec 2026). `&status=draft` in `lib/strapiCompat.js` is Strapi's draft switch, not the field.
- Orders are never written with the user's login (Jim, 14 Nov 2026): the Strapi Authenticated role has no create /
  update / delete on Order. The sign-in expiry above sets orders inactive with `STRAPI_ADMIN_TOKEN`; orders are made
  on tbwww (Enterprise contracts and seat orders: tbwww `lib/orders/seatRules.js`).
- `components/LicenseBanner.jsx` (root layout) shows the notices. Tests: `npm run test:license`, and after a build
  `npm run test:license:app`.

## Self-managed licences: Licences & Accounts (Phase 3, Jim, 15 Nov 2026)

- `/admin/licences` (`app/admin/licences/`, rules `lib/licence/selfManaged.js`, test `npm run test:licences`). Same
  records as tbwww's Enterprise seats: organisation, contract order with `seats` (its Administrator's own seat
  included), free seat orders. tbrunp and the helpapp licence checks read them unchanged.
- Self-managed wording (Jim, 26 Nov 2026): the page is **Enterprise Account Groups** (an organisation is an *account
  group*, e.g. a department); sales mode keeps **Licences & Accounts**. `createAccountGroup` makes the group, its
  Administrator and its products in one step (seats and date checked first); **Change products** edits them.
- `LICENSING_MODE` (`.env.local`): `sales` (default) or `self-managed`. A licence manager (self-managed, email in
  `LICENCE_MANAGERS`, Strapi `primary_role` Administrator) sets up companies (new Administrator accounts get a
  one-time password) and its contracts with `total` 0 and `checkout_session` `self-managed`, all in one form
  (`saveCompanyContracts`, Jim 23 Nov 2026, the same bundle rules as a CBT03 purchase): seats of CBT03, TBT03 and ABT03
  and one expiry date for the company; a product may be 0, at least 2 seats in total; a live product never below the
  seats in use, 0 ends it only while nobody but the Administrator holds a seat; every contract and seat order moves to
  the date.
- A company's Administrator (both modes): **Users, Roles & Seats** (`/admin/users`, Jim 26 Nov 2026) is the one people
  page: role dropdown (`setMemberRole`), a seat checkbox per product (a person may hold several licences), account
  status, new one-time password. One import from the resource pool (`lib/licence/parsePool.js`: a backup,
  tbResources.json, a tbrunp tbResources.js data file or a CSV; Human rows with an email) previews each row
  (`accountsFromPool`: Create account / Move in / Update role / Give seat / No change / Skip) and one Apply runs it.
  Existing accounts move in only from their own individual organisation when alone. A new account needs a seat
  (TBT03 by default, `defaultContract()`); with no seat left it is skipped (Jim, 16 Nov 2026); members without a seat
  get one (default TBT03). The pool's Administrator role is never given: a company may have
  several Administrators (Jim, 24 Dec 2026), added and removed on tbwww Your organisation only.
  One-time passwords are shown once and never stored. `/admin/licences` shows only products (and account groups
  for a licence manager).
- `/account/password`: Change password through Strapi `/auth/change-password` with the user's own login (the
  Authenticated role needs `changePassword`). No email needed.
- Enterprise contracts are bought only on tbwww CBT03 (Costbars, Timebars and Agilebars seats in one order, one date per
  company); Users, Roles & Seats shows a seat column per product the company has.
- Copies of tbwww, kept the same (only import paths differ; last synced 23 Nov 2026, orders 21 Dec 2026): `lib/org/orgRules.js`, `lib/orders/seatRules.js`, `lib/orders/addons.js` (add-ons; seat orders copy their contract's `addon_*` Booleans),
  `lib/orders/seatPrice.js`, `lib/orders/licenseOrders.js` (tbwww `lib/licenseOrders.js`), `lib/strapiAdmin.js`,
  `tests/fakeStrapi.mjs`. All writes use `STRAPI_ADMIN_TOKEN` on the server.

## Project alerts (notifications) (Jim, 1 Dec 2026)

- **Project Alerts** `/admin/notifications` (every signed-in user): people to alert, how (text / email / Pushover),
  thresholds, executive text, "Send now", and a preview. **Notification Setup (IT)** `/admin/notifications/setup`:
  Administrator only (role read again from Strapi, `lib/notifications/access.js`): which keys are set, where they
  go, a one-channel test, and **Send test** per person (ignores thresholds, quiet hours and the daily limit).
  `/admin/testnotifications` redirects there.
- Channels come from the server's keys only (`lib/notifications/channels.js`; values never leave the server):
  text = Brevo (`BREVO_API_KEY` + `BREVO_SMS_SENDER`) or Twilio (`TWILIO_*`; Brevo wins unless `SMS_PROVIDER=twilio`),
  email = Brevo (`BREVO_API_KEY` + `NOTIFICATION_EMAIL_FROM`), push = Pushover (`PUSHOVER_APP_TOKEN`, per-person
  `pushover_user_key`, `PUSHOVER_USER_KEY` default). A channel without keys is hidden from the form's choices.
- Every send goes through `deliverAlert()` (`lib/notifications/deliver.js`): publish check, scheduled run,
  `/api/notifications/send` (Send now / Send test), and `/api/notifications/test` (setup page, Administrator).
  No STOP wording in texts (Brevo turns those into marketing SMS).
- Keys: tbown `secrets.env` (listed in `templates/scripts/make-secrets.py`, copied to tbhelp `.secrets.env`).
- Test: `npm run test:notifications` (providers stubbed, no key needed).
- **Auto Alert** (Jim, 1 Dec 2026): pubset field `auto_alert` (tbbe timebar schema), ticked in the app's Publishing
  table (tbrunp `scripts/tbAutoAlert.js`). After a Publish of such a pubset the app POSTs `{ pubsetId }` to
  `/ai/publish-alert` (= `/api/ai/publish-alert`, same handler as `/api/notifications/on-publish`), which reads that
  pubset with the user's login, skips it when Auto Alert is off, and alerts at most once a day per person.
  App test: `npm run build && npm run test:notifications:app` (Strapi stubbed; `SHOTS=<dir>` also saves screenshots).

## User activity logging (Jim, 3 Dec 2026)

- Events go to the **tbactivity** container (`ACTIVITY_URL`, `ACTIVITY_INGEST_KEY`, server only); empty URL = off.
  The app never waits on it. Plan: "User Activity Logging – Plan v2".
- `lib/activity/send.js` (same file in tbwww): `sendActivity()`, and sign-in / failed sign-in / sign-out events
  called from `app/auth/auth.js`. `components/ActivityTracker.jsx` (same file in tbwww, mounted in `AuthProvider`):
  page views and visible time for signed-in users, posted to `/api/ev` (`app/api/ev/route.js`), which adds the
  session's user and accepts only `page_view`, `page_time`, `error`.
- **Activity** page `/admin/activity` (+ `/api/activity/<report>`): rule in `lib/activity/access.js`, role and
  customer_id re-read from Strapi: emails in `GLOBAL_ADMIN` (.env.local, Timebars Ltd. staff, either LICENSING_MODE)
  see every organisation; `primary_role` Administrator or Project Manager see their own `customer_id`; nobody else.
  The tenant is set on the server, never taken from the browser.
- The page shows one day (default today, the viewer's own days) or a date range. **Download Excel**
  (`/api/activity/export`, exceljs, server side) gives the raw events of that period, same tenant rule, up to 100 000 rows.
  Pages are grouped by Customer ID. **Clear logs** (`/api/activity/clear`): GLOBAL_ADMIN only, one Customer ID or all;
  the account list stays. Events are kept for this month and the two before (tbactivity `ACTIVITY_RETENTION_MONTHS=3`).
- Staff see at the top of `/admin/activity` whether anything is recorded (`lib/activity/status.js`, tbactivity `/status`).
- Test: `npm run build && npm run test:activity:app` (Strapi and tbactivity stubbed).

## Before any git work: check the other branches first (Jim, 12 Dec 2026)

Work was lost between sessions because a branch was started from an old main while earlier `claude/*` branches
still held work that was never merged. Before creating a branch, committing or pushing, in **every** repo the task
touches:

1. `git fetch origin --prune`, then start from the latest `origin/main`, never from an old clone or an old branch.
2. List the remote branches (`git branch -r`). For each branch other than `main`, check what it holds that main
   does not: `git log --oneline origin/main..origin/<branch>`.
3. If any branch has commits that are not on main, **stop and tell Jim before creating anything**: name the branch,
   its commits, any open PR, and whether it merges cleanly into main (`git merge-tree --write-tree origin/main origin/<branch>`).
   Never delete it, build on top of it, or ignore it.
4. Start new work only when main holds every earlier branch's work, or Jim says to go ahead.
5. When the work is done, give Jim one command that merges the branch into main, pushes main, deletes the branch on
   GitHub and locally, and prunes (`git fetch --prune`).

## Project trends (Jim, 15 Dec 2026)

- Design and plan: tbcdn `markdown/Design Docs/Project Trends tbtrend Design and Plan.md` and `... Implementation Plan.md`.
- Switch: `TREND_ENABLED=true` (`.env.local`, written by tbown from `TRENDS=yes`); no order or licence check. Store: the
  trend Strapi 5 (`TREND_STRAPI_URL`, `TREND_STRAPI_TOKEN` server only), container `tbtrend-strapi` on tbnet (its admin
  may have a public name, tbown `TREND_ADMIN_HOST`; Cloud never uses it).
- `/api/ai/trend-capture` (app: `/ai/trend-capture`, tbrunp `scripts/tbTrendCapture.js`): reads the published pubset
  (`tb`, `tbmdjoined`, `tbadminpanel`, `tbbaseline`) with the user's login, `lib/trend/transform.js` builds the rows (field
  version 3, Jim 16 Dec 2026 (now 4, below): `bars`, `projects`, wide `metadata`; columns named after the source field, `trendColumnName()`;
  v3 adds each Project row's `baseline_taken_on / _by / _note` and a `baselines` list, BL01 first; readers take v2 too,
  `TREND_MIN_FIELD_VERSION`), `lib/trend/store.js` writes one `trend-snapshots` entry per pubset per report date (an unlabelled one is
  replaced, a labelled one kept). Contract: `lib/ai/contract.md`.
- `lib/trend/fields.js` is the same file as tbrunp `scripts/config/trendFields.js`: change both, raise `TREND_FIELD_VERSION`.
- **Project Number key** (field version 4, Jim 16 Dec 2026, plan Revision 3): a Project's history follows its
  `tbMDProjectNumber` (trimmed, upper case; `normalizeProjectNumber`, `checkProjectNumbers` in fields.js), never the pubset.
  Hidden key = Customer ID + number. Capture leaves out a Project with no number or a repeated one (`skipped`); snapshots
  carry `project_numbers` ("|PNX001|", filtered with `$contains`) and `project_list`. Readers pick a Project
  (`lib/trend/projects.js`: `projectsOfList`, `pickProjectSnapshots`: one per report date and label, the last captured
  wins). `/api/ai/trend-numbers` (GET) answers the tenant's numbers for the app's lock and copy guard.
  `TREND_MIN_FIELD_VERSION` = 4 (older snapshots were test data). The app stops a Publish of a Trend-ticked pubset while
  a number is missing or repeated and locks the numbers (tbrunp `scripts/tbTrendLock.js`, admin panel `apTrendNumbers`).
- **Project Finish milestone** (field version 5, Jim 17 Dec 2026): a milestone under each trended Project named with
  "finish" and "project" / "proj" or "contract" / "cont" (Jim, 26 Dec 2026), any date, in the baseline (BL01), found by its
  parent link (`isUnderProject`), not `tbHierarchyOrder`. The app stops a Publish without it (tbrunp
  `trendPublishGate`); nothing locks it. Capture adds `finish_milestone_*` and `bars_after_finish` to each Project row
  (`findFinishMilestone` in `lib/trend/fields.js`; the latest one wins; a milestone's date is its start). The Earned Value
  report plans to its baseline date and uses its date as the forecast finish (`finishSource`); without it the Project
  bar's dates and a `finishWarning` (Jim, 17 Dec 2026).
- Risks, issues and CRs are left out of trend bars; Re-Publish and Bulk Update never capture (Jim, 15 Dec 2026).
- **Trends page** `/trends` (Jim, 16 Dec 2026; nav item only when `session.user.trendEnabled`): pick snapshots, Download
  Excel. `/api/trend/snapshots` (list) and `/api/trend/export` (exceljs, server side; About, Bar history, Project history,
  Metadata, Snapshots; `lib/trend/workbook.js`, pure). Tenant rule `lib/trend/accessRules.js` (pure): GLOBAL_ADMIN one
  organisation at a time, Administrator / Project Manager their `customer_id`, others pubsets they own; snapshot ids from
  the browser are kept only if they are in the tenant's list. Request checks `lib/trend/request.js`. Limits 200 snapshots,
  200 000 bar rows. User help: Cloud Publishing Guide section 14; admin: Administrators Guide 17.11.
- **Earned Value** `/trends/ev` (Jim, 16 Dec 2026; plan and his answers: tbcdn `Project Trends Earned Value Report Plan.md`):
  `/api/trend/ev?project=<Project Number>` (JSON; `&format=xlsx&unit=` for the Excel), rules in `lib/trend/earnedValue.js` (pure).
  The mix (plan revision 2): BAC, EV (= BAC x %) and AC from the Project row; the leaf bars' baselines (no L5) only shape
  the PV curve, scaled to the Project's baseline dates and BAC. Each report date is measured against the baseline its
  snapshot froze; changes come from snapshot to snapshot and from the v3 baseline history (flags, earlier curves dashed,
  BAC steps). ES / SV(t) / SPI(t) / projected finish by Earned Schedule, EAC, VAC, TCPI. The licence picks the product (`getActiveProductCodes`, `evProduct`): Timebars
  hours + cost, Costbars cost + hours, Agilebars hours only. SPI / SPI(t) / CPI: Green >= 0.95, Yellow >= 0.90, Red below.
  No live point: the chart's Report Date line is the snapshot's `report_date` (apStatusDate); the run date is shown.
  Tests: `tests/trend-ev.mjs` (in `test:trend`), `tests/trend-ev-app.mjs` (in `test:trend:app`). Help: Cloud Publishing Guide 14.
- **Archive and recycle bin** (Jim, 17 Dec 2026; plan: tbcdn `Project Trends Delete Archive and Recycle Bin Plan.md`): trend
  Strapi collection `trend-archives` (snapshot fields + `state` archived|deleted, `moved_at`, `moved_by`, `original_id`,
  `reason`). `/trends` tabs Snapshots / Archive / Recycle bin (`TrendArchiveTabs.jsx`); `/api/trend/archive` (GET list, POST
  archive|delete), `/api/trend/restore`, `/api/trend/recycle-bin/empty`. Store calls `lib/trend/archive.js` (copy, then
  delete the original, the copy is removed again if that fails); pure rules `lib/trend/archiveRules.js`: `canActOn` =
  GLOBAL_ADMIN, `captured_by`, pubset `owner`, Administrator of the snapshot's Customer ID; deleted = restorable 7 days;
  Empty removes only rows deleted more than 7 days ago (GLOBAL_ADMIN too, `everywhere` for all organisations). Excel
  `archived=1` (Include archived tick; column `snapshot_state`); EV answers `missing` (a note under the chart).
- **Report date only moves forward** (Jim, 17 Dec 2026): `trend-capture` answers 409 (`reportDateBehind`) when a Project
  Number already has a live snapshot with a later report date (`reportDateProblems`); the app's popup shows it first.
- Tests: `npm run test:trend` (no network); after a build `npm run test:trend:app` (both Strapis stubbed).

## Add-ons turn features on and off (Jim, 21 Dec 2026)

- Add-ons (AI, Notifications and Alerts, Trend Publishing, Earned Value, Activity Logging) are bought on tbwww and stored
  on the order (`addon_*`). A person has an add-on when any live order of theirs (own licence or company seat) has it.
  Rule: `lib/orders/addons.js` (copy of tbwww); reader: `lib/license/addons.js` (`getActiveAddons`, user's own JWT).
- GLOBAL_ADMIN emails have every add-on. Self-managed (on-prem) contracts get every add-on (`lib/licence/selfManaged.js`).
- Menus: `session.user.addons`, set at sign-in (`app/auth/auth.js`), so menus follow a purchase at the next sign-in.
  Pages read Strapi fresh: `addonGate(key)` (`components/AddonGate.jsx`) on `/help/ask` (ai), `/admin/notifications`
  (alerts), `/admin/activity` (activity), `/trends` (trend), `/trends/ev` (ev).
- Routes: `guard(request, { addon })` (`lib/ai/guard.js`, cached a minute, 403 without it; skipped with
  AI_REQUIRE_LOGIN=false): every AI route needs `ai`, `trend-capture` needs `trend`. `/api/notifications/on-publish`
  and `/send` need `alerts`. Not gated: `samples`, `trend-numbers`, the setup page's test, the scheduled alert run.
- Activity Logging: without the add-on nothing is logged (tbactivity checks it; Jim 21 Dec 2026). Tests stub `/orders` with `addon_*` flags.

## Allowances and the Usage page (plan step 4, Jim 21 Dec 2026)

- Operator guide: Administrators Guide 17.12 (what is limited, where the numbers are, how to give extra, cleanup).
- Four allowances per seat, pooled per organisation (Customer ID): AI credits (`ai`), texts and emails/Pushover
  (`alerts`), snapshots kept (`trend`). Numbers on the Strapi Product row (`limit_ai_credits`, `limit_texts`,
  `limit_messages`, `limit_snapshots`); empty = `DEFAULT_LIMITS` in `lib/usage/rules.js` (T02 150/25/500/100,
  T03 300/50/1000/250). Rules pure in `lib/usage/rules.js` (`npm run test:usage`); reads in `lib/usage/server.js`.
- Counters: tbactivity `/usage/*` (`ACTIVITY_URL`, `ACTIVITY_INGEST_KEY`); snapshots counted in the trend Strapi (live +
  archived). Allowances read with `STRAPI_ADMIN_TOKEN`, cached 5 min. Fails open when a service is down.
- Checks: `guard()` with `addon: 'ai'` spends credits (1, or 3 for heavy routes, `aiCreditsFor`; 5 % overrun);
  `deliverAlert(..., { org })` spends texts / messages per channel; `trend-capture` checks `snapshotRoom()`.
  80 % = warning, then 429. Not limited: GLOBAL_ADMIN, `LICENSING_MODE=self-managed`, self-managed contracts.
- `/usage` page (account menu): meters, who used what (Administrator / PM), Free up snapshots (to the recycle bin);
  GLOBAL_ADMIN: every organisation and Give extra (`usage_extra`, one month). `/api/usage`, `/api/ai/usage` (the app).
- Activity Logging without the add-on: nothing is recorded for the organisation (tbactivity `src/addonGate.js`).
- **Top-ups** (Jim, 22 Dec 2026): bought on tbwww `/sales/topup` (rules there: `lib/orders/topup.js`), read here as paid orders with
  `order_type` `topup` for the month (`orgTopups` in `lib/usage/server.js`) and added to the limit. AI, texts, messages; not snapshots.
- **Tokens per AI call** (Jim, 22 Dec 2026): `lib/usage/tokens.js`. `guard()` starts a caller record before its first await
  (AsyncLocalStorage), `gemini.js` / `claude.js` call `recordTokens()`, tbactivity keeps one row per call without the email.
  Staff cost view on `/usage`: `lib/usage/aiCost.js`, prices in `lib/ai/prices.js`.

## Never log secrets (Jim, 22 Dec 2026)

- No login token, password, session or whole user record in any `console.*`, server or browser. Log an id, not the object.
- axios errors carry the request (token, password): `lib/axiosSafeErrors.js` hides it from printing. It is installed in
  `config/site.js` for every axios client. Test: `npm run test:logs`.
