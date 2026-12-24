# Task 2.62 — Complete AI Advisor Dashboard UI Integration & Operations Control Centre (`WPCP-P2.62-V01`)

**Date:** 2026-12-21  
**Project:** `WPCarePoint.co.uk` Rebuild & Controlled Reopening  
**Stage:** Stage 2 — Design & Development ONLY (`IN PROGRESS`)  
**Task ID:** `WPCP-P2.62-V01`  
**Status:** **`COMPLETED LOCALLY`**  
**Next Valid Task ID:** **`WPCP-P2.63-V01`**  
**Decisions:** Preserves `Tasks 1.1–2.61` and `Decisions #1–#75` verbatim. **No `Decision #76` created.**  
**Stage 3 Verdict:** **`NOT READY / NOT AUTHORISED`** (`VER-17` strictly **`ON HOLD`** per `#72`; `VER-04`–`VER-06` & `VER-18` remain `BLOCKED`).

---

## 1. Governance & Authority Verification

Before editing any code, `PROJECT_STATUS.md`, `PROMPT_REGISTER.md`, `TASK_2_60_AI_ADVISOR_FULL_ACTIVATION_AND_AUTONOMOUS_INTELLIGENCE.md`, and `TASK_2_61_AI_OPERATIONS_RELIABILITY_PROVIDER_RESILIENCE_AND_QUALITY_ASSURANCE.md` were verified:
- `WPCP-P2.61-V01` is recorded as `COMPLETED LOCALLY`.
- **`WPCP-P2.62-V01`** is the exact next valid Stage 2 task ID with zero register conflict.
- Preserved password-only Express backend, bearer-token authentication, `Cache-Control: no-store`, local JSON workspace storage, email-only `/contact/` (`Decision #54`), zero Firebase/Firestore restoration, zero production deployment, zero DNS/email changes, zero auto-publishing, and all seven primary `/69admin → AI Advisor` sections.

---

## 2. Critical Bugs Found & Fixed

1. **API Response Contract Mismatch (`src/lib/aiOperationsService.ts` & `src/components/admin/AdminDashboard.tsx`)**
   - Every Operations mutation route in `server.ts` returns `{ ..., operations: AiOperationsSnapshot }` (plus `deduplicated`, `queuedCount`, `skippedUnavailable`, `platformSnapshot`, `advisorSnapshot`).
   - Previously, `aiOperationsService.ts` and `AdminDashboard.tsx` expected `res.snapshot`, `res.deduped`, and `res.queued.length`, causing `Run All Available Features` to throw a `TypeError` and other Operations actions to overwrite `operationsSnapshot` with `undefined`.
   - Fixed all response types and all 10 mutation handlers to consume `res.operations`, `res.deduplicated`, `res.queuedCount`, `res.platformSnapshot`, and `res.advisorSnapshot`, and to call `refreshOperations()` after feature toggles and single-feature runs.
   - Removed a duplicate type import block caught by `tsc --noEmit` in `src/lib/aiOperationsService.ts`.

2. **Silent Error Swallowing & Missing Loading/Recovery State (`src/components/admin/AdminDashboard.tsx`, `AdminAiAdvisorPanel.tsx`, `AdminAdvisorPlatformTab.tsx`)**
   - Previously, `fetchAiOperations` errors were swallowed in `.catch(() => {})`.
   - Added explicit `operationsLoading` and `operationsError` state (cleared on session expiry), dedicated `refreshOperations()`, `401` session expiry handling, poll error surfacing after 2 consecutive failures, and explicit loading/error/retry banners across `Control Centre`, `All AI Features`, `AI Workspace`, `Settings & Configuration`, and `Health & Diagnostics`.

3. **Cramped Workspace Layout (`src/components/admin/AdminAdvisorPlatformTab.tsx`)**
   - `OperationsWorkflowsAndQueuePanel` was previously nested inside a `lg:col-span-4` sidebar next to the AI Workspace chat, squeezing 5 workflow cards, the job queue, deep SEO/GEO/AEO/LLM snapshot, competitor form, and unified recommendations into 33% viewport width.
   - Moved `OperationsWorkflowsAndQueuePanel` out to render full-width beneath the Chat grid.

---

## 3. UI Integration & Endpoint Mapping Across All 7 Sections

All 7 existing primary sections remain intact and connected to real Express endpoints:
1. **Control Centre** (`GET /api/admin/advisor/platform/control-centre`, `GET /api/admin/advisor/operations`, `POST /api/admin/advisor/operations/features/activate-ready`, `POST /api/admin/advisor/operations/features/run-all`):
   - Live KPI strip: Total registered (19), Active, Ready, Disabled, Config required, Degraded/failed, Queue depth, Pending approvals, Reports available.
   - 4-card live status strip: Current Queue Execution, Recurring Schedules, AI Provider & Models (`gemini-3.5-flash-lite` → `gemini-4-hydrogen`), Last Full Website Analysis.
   - Provider Resilience card with failure-category badges and expandable **Recent Redacted Provider Calls** table (`recentCalls`, zero secrets/prompts).
   - Filterable Activity Feed (type & severity filters; silent truncation removed).
2. **All AI Features** (`PATCH /api/admin/advisor/platform/features/:id`, `POST /api/admin/advisor/platform/features/:id/run`):
   - Merged with authoritative 8-state server statuses (`ACTIVE`, `READY`, `CONFIG_REQUIRED`, `DEGRADED`, `DISABLED`, `RUNNING`, `FAILED`, `NOT_IMPLEMENTED`).
   - Search by ID/name/module/description/capability, 8-state `<optgroup>` filter, feature ID code badge, expandable `Inspect` panel (`aria-expanded`), and inline `role="alertdialog"` confirmations for `Run`, `Enable`, and `Disable`.
3. **AI Workspace** (`POST /api/admin/advisor/operations/workflows/run`, `jobs/:id/cancel`, `jobs/:id/retry`, `competitors`, `recommendations/queue`):
   - Full-width Operations panel beneath Chat with 5 workflow cards.
   - Searchable/status-filterable Background Job Queue with expandable **Job Detail Inspector** panel and Cancel/Retry controls.
   - 6-tab **SEO, GEO, AEO & LLM Intelligence Workspace** exposing full `latestDeepAnalysis`: `GEO / AEO / LLM Signals`, `Technical & Pages` (severity filter + searchable pages table), `Links & Orphans`, `Blogs & Cannibalisation` (integer `0..100` overlap score), `Competitor Evidence`, and `7/30/60/90 Plans` with `Send to Approval Queue` (routes strictly into `pending`-only queue) plus non-guarantee disclaimer.
   - Competitor Watchlist CRUD with inline remove confirmation and direct `Run Competitor Check`.
   - Unified Recommendations with search/status/priority/source filters (no 30-item truncation).
4. **AI Reports** (`GET /api/admin/advisor/platform/reports/:id/export`): Search, feature, module, priority, date filters, preview, formula-safe CSV and Markdown export.
5. **Execution History**: Connected to `operationsSnapshot.jobs` with search, feature/status/`From`/`To` date filters, retry count derivation, duration, detail view, and retry.
6. **Settings & Configuration** (`GET /api/admin/advisor/platform/settings`, `PUT /api/admin/carebot-config`, `PATCH /api/admin/advisor/operations/schedules/:id`, `POST /api/admin/advisor/operations/schedules/:id/run`): All 9 recurring schedules (enable/disable, pause/resume, interval hours, run now), non-secret provider/GSC status, and live CareBot config editor. `ai-gsc-performance` and `ai-carebot` remain honestly `CONFIG_REQUIRED`.
7. **Health & Diagnostics** (`GET /api/admin/advisor/health`): Live backend/auth/storage/provider health, Python/C++ runtime card, and redacted telemetry.

### Modified Files
- `/src/types/aiOperations.ts`
- `/server/advisor/aiOperationsEngine.ts`
- `/src/lib/aiOperationsService.ts`
- `/src/components/admin/AdminDashboard.tsx`
- `/src/components/admin/AdminAiAdvisorPanel.tsx`
- `/src/components/admin/AdminAdvisorControlCentreSections.tsx`
- `/src/components/admin/AdminAdvisorPlatformTab.tsx`
- `/src/components/admin/AdminAdvisorOperationsPanel.tsx`

Final polish pass also added a **Cancel** button to exit Competitor Watchlist edit mode, explicit loading/error/retry banners for authoritative 8-state statuses on the **All AI Features** tab, and retry counts inside the **Execution Detail** inspector.

---

## 4. Verification & QA Results

- **Build & Type Check:** `compile_applet` (`Build succeeded`) and `lint_applet` (`tsc --noEmit`, exit 0) both passed cleanly after restarting dev server on port 3000.
- **Canonical Public Routes (`127.0.0.1:3000`):** All 9 routes (`/`, `/services/`, `/services/website-care-support/`, `/blog/`, `/contact/`, `/about/`, `/book-appointment/`, `/white-label-wordpress-support-uk/`, `/69admin/`) returned `HTTP 200`.
- **Public CMS Isolation:** `GET /api/cms/public` returned `HTTP 200 application/json` with `0` leaked private ops fields/keys.
- **Unauthenticated Admin API Security:** `GET /api/admin/advisor/status`, `/gsc/status`, `/strategy`, `/conversion`, `/bi`, `/platform`, `/health`, `/operations`, and all `/operations/*` mutation endpoints (`activate-ready`, `run-all`, `workflows/run`, `schedules/:id`, `competitors` POST/DELETE, `recommendations/queue`) returned **`HTTP 401`** with **`Cache-Control: no-store`**.
- **Python SEO Engine:** `server/advisor/seo_agent.py` exited `0` in both `audit` mode and `deep_operations` mode (`deepOperations` returned 21 fields).
- **Unit & Security Checks (`npx tsx`):**
  - `validateCompetitorPublicUrl`: rejected `7/7` SSRF/unsafe URLs (`127.0.0.1`, `localhost`, `169.254.169.254`, `10.0.0.1`, `192.168.1.1`, `file://`, `javascript:`) and accepted `https://example.co.uk/services/`.
  - `escapeControlCentreCsvCell`: neutralized `=`, `+`, `-`, `@` spreadsheet formulas cleanly.
  - `getProviderResilienceSnapshot()` + `aiOperationsEngine.ts`: verified `availability: "connected"`, `12` redacted `recentCalls`, zero secret leakage, and `primaryModel`/`fallbackModel` attached in `getAiOperationsSnapshot().providerResilience`.
- **Read-Only Live Production Check:** `https://wpcarepoint.co.uk/api/admin/advisor/operations` returned **`HTTP 404`** (`text/html; charset=utf-8`), confirming the live public domain remains a static GitHub Pages host with no Express backend.
- **Local Playwright Chromium QA:** Verified `/` and `/69admin/` across `1440×900`, `768×1024`, and `390×844` (`6/6` captures): `0` console errors, `0` page errors, `0` horizontal overflow (`scrollWidth === innerWidth`). Temp screenshots in `/tmp/qa_p262_*.png` were removed after verification.
- **Honest Limitation:** Authenticated click-through of `/69admin/ → AI Advisor` sub-tabs in Playwright could not be executed because the owner's hashed password gate protects `/69admin/` (never read, guessed, or reset). Live authenticated browser QA remains for the owner with their existing session.

---

## 5. Remaining Genuine Prerequisites

- **`ai-gsc-performance` (`CONFIG_REQUIRED`):** Requires verified Google Search Console credentials in the Express server environment.
- **`ai-carebot` (`CONFIG_REQUIRED`):** Requires initial owner CareBot configuration save inside Settings & Configuration.
- **Live Domain Backend:** `https://wpcarepoint.co.uk` serves static HTML only (`404 text/html` on `/api/*`); full-stack Express hosting belongs to future Stage 3 cutover once `VER-04`–`VER-06`, `VER-18`, and owner approval clear (`VER-17` remains `ON HOLD`).
