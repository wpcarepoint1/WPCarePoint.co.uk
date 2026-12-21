# WPCP-P2.59-V01 — Complete AI Advisor Functionality Restoration, Unified Dashboard Controls & End-to-End Integration

**Project:** WPCarePoint.co.uk Rebuild & Controlled Reopening  
**Stage:** Stage 2 — Design & Development (`IN PROGRESS — LOCAL DEVELOPMENT ONLY`)  
**Task ID:** `WPCP-P2.59-V01`  
**Date:** 2026-12-21  
**Status:** **COMPLETED LOCALLY (UNIFIED 7-SECTION DASHBOARD, SERVER-ENFORCED CONTROLS, REAL EXECUTION LOGGING, LIVE GEMINI CHAT & END-TO-END BACKEND INTEGRATION VERIFIED; STAGE 3 `NOT READY / NOT AUTHORISED`)**  
**Decisions Preserved:** `#1–#75` verbatim (**no `Decision #76` created**)  
**Tasks Preserved:** `1.1–2.58` verbatim  
**`VER-17` Status:** Strictly `ON HOLD` (`Decision #72`)  
**Next Valid Task ID:** `WPCP-P2.60-V01`

---

## 1. Scope & Register Verification

Before editing any file, `PROJECT_STATUS.md`, `PROMPT_REGISTER.md`, and `TASK_2_58_AI_ADVISOR_BACKEND_UNAVAILABLE_ROOT_CAUSE_REPAIR_AND_RELIABILITY.md` were checked and confirmed `WPCP-P2.58-V01` as the latest completed task and **`WPCP-P2.59-V01`** as the next valid registered Task ID.

Strict governance boundaries maintained:
- Preserved `Tasks 1.1–2.58` and `Decisions #1–#75` verbatim; no `Decision #76` created.
- Password-only Express backend authentication (`server/auth/adminPasswordAuth.ts`) and local JSON workspace storage (`server/admin/workspaceStore.ts`) preserved.
- Zero Firebase Auth, Google login, or Firestore restoration.
- Zero DNS, MX, SPF, DKIM, DMARC, email, hosting, or production deployment changes.
- `/contact/` remains email-only (`Decision #54`); zero automated emails/WhatsApp; recommendations remain approval-gated (`pending`-only) with rollback support.
- `VER-17` remains strictly `ON HOLD`; Stage 3 remains **`NOT READY / NOT AUTHORISED`**.
- `ai-gsc-performance` and `ai-carebot` remain honestly labelled `config_required` until genuinely configured.

---

## 2. Confirmed Root Causes

### Live Domain Environment Root Cause (Confirmed Read-Only)
- `GET https://wpcarepoint.co.uk/api/admin/auth/status` returns **`HTTP 404` (`text/html`)** because the live public domain serves a static GitHub Pages build with no Node.js/Express backend during Stage 2.
- The `Static Browser Mode — Express Backend Not Present` recovery screen now explicitly separates what works in static browser mode versus what requires the live Express backend, without exposing local dev URLs as production endpoints or modifying DNS/hosting.

### Functional Backend & Dashboard Defects Resolved in `WPCP-P2.59-V01`
1. **Cosmetic-only feature toggles:** Disabling an AI feature in the Control Centre did not block direct Express API calls. Now enforced server-side via `assertAdvisorFeatureEnabled` across both the hub runner and direct `/api/admin/advisor/*` routes (returning HTTP `400` on `FEATURE_DISABLED:`).
2. **Incomplete execution logging:** Hub-triggered feature runs were not consistently recorded into `callLogs` with timestamps, duration, data sources, result summaries, or redacted failures. Added `recordFeatureExecutionLog` covering both success and failure (avoiding double-logging `ai-business-strategist`).
3. **Attribution mismatch:** Strategy generation logged as `generate_strategy` / `business_strategy` could be misattributed to `ai-cross-module`. Fixed explicit `featureId` matching in `advisorControlCentre.ts` and `advisorPlatformEngine.ts`.
4. **Synthetic timestamp on `ai-cross-module`:** Removed `new Date().toISOString()` fallback on `ai-cross-module` and `rep-cross-module`, replacing it with persisted `lastContextRefreshIso` (updated only on explicit context refresh).
5. **Unrunnable `ai-lead-intelligence` & missing options:** Enabled `canRunFromHub: true` on `ai-lead-intelligence` with its dedicated runner branch, and added schema-driven `runOptionsSchema` controls in the directory view.
6. **Missing operational controls & visibility:** Added report **AI Feature** and **Date (`from`/`to`)** filters, clickable **Execution Detail panel** with **Retry** button, **Settings & Configuration** (`GET /api/admin/advisor/platform/settings` + live inline CareBot editor saving to `PUT /api/admin/carebot-config` + GSC env var presence booleans), and **Health & Diagnostics** with a 6-item Stage 3 Production Deployment Readiness checklist.

---

## 3. Exact Files Created / Modified

1. **`/src/types/advisorPlatform.ts`**
   - Added `AdvisorAnalysisType` (`'general' | 'audit_review' | 'growth_plan' | 'risk_check' | 'content_brief' | 'technical_triage'`).
   - Extended `AdvisorChatMessage` (`analysisType?`), `AiCallLogEntry` (`startedAtIso?`, `completedAtIso?`, `featureId?`, `dataSourcesUsed?`, `resultSummary?`, `reportRef?`), `AiFeatureRunOptionField` (`options?: string[]`), `AiFeatureRegistryEntry.runOptionsSchema?`, `UnifiedExecutionHistoryEntry` (`startedAtIso?`, `completedAtIso?`, `durationMs?`, `retryable?`), and `AiPlatformSettingsSummary`.
2. **`/server/advisor/advisorControlCentre.ts`**
   - Added `lastContextRefreshIso?` to `ControlCentreBuildInput`.
   - Removed fake `new Date().toISOString()` on `ai-cross-module` and `rep-cross-module`.
   - Fixed `generate_strategy` / `business_strategy` attribution and explicit `log.featureId` resolution.
   - Set `ai-lead-intelligence` `canRunFromHub: true`, added `runOptionsSchema` across configurable runnable features, and populated `startedAtIso`/`completedAtIso`/`durationMs`/`retryable` on `executionHistory`.
3. **`/server/advisor/advisorPlatformEngine.ts`**
   - Added persisted `lastContextRefreshIso: string | null` and `invalidateAdvisorContextCache(markExplicitRefresh = false)`.
   - Exported `isAdvisorFeatureEnabled`, `assertAdvisorFeatureEnabled`, `recordFeatureExecutionLog` (`specialistRole?: AdvisorSpecialistRole | null`), and `getAiPlatformSettingsSummary(deps)` (non-secret provider/models/timestamps/redacted error, GSC status & env var presence booleans, CareBot config state, and 6-item Stage 3 readiness checklist).
   - Passed `lastContextRefreshIso` into all 3 `buildAiControlCentreSnapshot` calls.
   - Updated `generateBusinessStrategy` and `askAdvisorPlatformChat` (with `analysisType`) to enforce `assertAdvisorFeatureEnabled` and log accurate execution metadata.
4. **`/server.ts`**
   - Enforced `assertAdvisorFeatureEnabled` (HTTP `400` on `FEATURE_DISABLED:`) on `/api/admin/advisor/run`, `/ask`, `/competitors/scan`, `/uk-research`, `/proposals/generate`, `/automation/run-cycle`, and `/strategy/refresh` (plus `/platform/strategies/generate` and `/platform/chat` enforced in engine).
   - Logged `context_refresh` in `POST /api/admin/advisor/platform/context/refresh` (with `invalidateAdvisorContextCache(true)`).
   - Forwarded `analysisType` in `POST /api/admin/advisor/platform/chat`.
   - Added bearer-protected, `Cache-Control: no-store` **`GET /api/admin/advisor/platform/settings`**.
   - Upgraded `POST /api/admin/advisor/platform/features/:id/run` with `case 'ai-lead-intelligence':`, option passthrough, exact return fields, and `recordFeatureExecutionLog` on both success and failure.
5. **`/src/lib/advisorPlatformService.ts`**
   - Added `fetchAdvisorPlatformSettingsApi(token)` and optional `analysisType?: AdvisorAnalysisType` on `askAdvisorPlatformChatApi`.
6. **`/src/components/admin/AdminAdvisorHealthPanel.tsx`**
   - Updated static-host recovery view (`variant="recovery"`, `isStaticHost`) with a clear Express backend dependency box distinguishing static browser mode from live Express backend requirements.
7. **`/src/components/admin/AdminAdvisorControlCentreSections.tsx`**
   - Delivered 6 operational views:
     - `AiControlCentreView` (9 KPIs, 6 quick-action tiles, config-required attention block, recent runs & reports).
     - `AiFeaturesDirectoryView` (searchable/filterable 19 features, inline run options panel driven by `runOptionsSchema`, Open / Run / Options / Configure / Report / History / Enable-Disable actions).
     - `AiReportsCentreView` (Search, **AI Feature**, **Module**, **Priority**, **Date From/To**, Sort, detail view, CSV & Markdown export).
     - `AiExecutionHistoryView` (ID, start/completed timestamps, duration, data sources, result/error, clickable **Detail Panel**, and **Retry** action for eligible failed runs).
     - `AiSettingsConfigView` (non-secret AI provider/model/last OK/last error summary, `ai-gsc-performance` env var presence booleans, live inline `ai-carebot` editor saving via `PUT /api/admin/carebot-config`).
     - `AiHealthDiagnosticsView` (`AdminAdvisorHealthPanel` + Stage 3 Production Deployment Readiness table).
8. **`/src/components/admin/AdminAdvisorPlatformTab.tsx`**
   - Reorganised into **7 primary sections**: `Control Centre`, `All AI Features`, `AI Workspace`, `AI Reports`, `Execution History`, `Settings & Configuration`, and `Health & Diagnostics`.
   - Kept compact secondary `Intelligence tools:` bar preserving all 9 Intelligence Hub tools (`16-Source Context`, `Business Strategist`, `Cross-Module`, `Action Planner`, `Predictive Insights`, `Research Centre`, `Project Memory`, `Quality Control`, `AI Monitoring`).
   - Upgraded `AI Workspace` (`chat`) with `analysisType` selector (`general`, `audit_review`, `growth_plan`, `risk_check`, `content_brief`, `technical_triage`), specialist description, preserved input on error, inline `chatError` banner, and `Open Classic SEO Q&A` jump button.
9. **`/src/components/admin/AdminAiAdvisorPanel.tsx`**
   - Preserved all classic sub-tabs (`queue`, `council`, `competitors`, `ukLocal`, `blogPlan`, `pages`, `strategy`, `conversion`, `bi`, `performance`, `automation`, `ask`) and forwarded settings, CareBot save, run options, and retry props into `AdminAdvisorPlatformTab`.
10. **`/src/components/admin/AdminDashboard.tsx`**
    - Added `platformSettings` & `platformSettingsLoading` state (reset on session expiry), non-blocking fetch on platform load, `options` passthrough on `onPlatformRunFeature`, and `onRefreshPlatformSettings` + `onSaveCareBotConfig` (`saveCareBotConfig` + `applyCareBotOverride` + immediate refresh).

---

## 4. 19-Feature Unified AI Registry Status

| Feature ID | Name | Activation Status | Hub Runnable |
|---|---|---|---|
| `ai-daily-audit` | Daily AI SEO & Demand Audit | `active` | Yes |
| `ai-proposal-generator` | Work Proposal Generator & Approval Queue | `active` | Yes |
| `ai-competitor-scan` | Live Competitor Gap Scanner | `active` | Yes |
| `ai-uk-research` | UK & Surrey Keyword Research | `active` | Yes |
| `ai-page-matrix` | 31-Page SEO & Metadata Matrix | `active` | Yes |
| `ai-blog-plan` | Blog Plan & Editorial Briefs | `active` | No (sub-tab) |
| `ai-content-strategy` | Content Strategy & Keyword Overlap Engine | `active` | Yes |
| `ai-conversion-intelligence` | Conversion Optimisation & Friction Audit | `active` | Yes |
| `ai-lead-intelligence` | Lead Pipeline Intelligence | `active` | **Yes** *(enabled in P2.59)* |
| `ai-business-intelligence` | Unified Business Intelligence & Reports | `active` | Yes |
| `ai-gsc-performance` | Google Search Console Performance Sync | **`config_required`** | No |
| `ai-automation-engine` | Smart Automation Scheduler & Safety Lock | `active` | Yes |
| `ai-ask-advisor` | Ask Advisor (Classic Q&A) | `active` | No (sub-tab) |
| `ai-care-intelligence` | WordPress Care & Maintenance Intelligence | `active` | Yes |
| `ai-support-intelligence` | Support Desk Intelligence | `active` | Yes |
| `ai-cross-module` | Cross-Module Reasoning & Predictive Insights | `active` | Yes |
| `ai-business-strategist` | AI Business Strategist & Action Planner | `active` | Yes |
| `ai-platform-chat` | Multi-Turn AI Specialist Chat & Quality Gate | `active` | No (AI Workspace) |
| `ai-carebot` | CareBot Public Site Assistant Config | **`config_required`** | No (Settings inline editor) |

Total: **19 features** — **17 `active`**, **2 `config_required`** (`ai-gsc-performance`, `ai-carebot`).

---

## 5. Verification Results

All runtime tests ran against the restarted local Express server (`http://127.0.0.1:3000`), with `server/.cache/` backed up before mutating checks and cleanly restored afterwards.

| Verification Check | Result | Evidence |
|---|---|---|
| `compile_applet` | **PASS** | `Build succeeded - the applet is compiled` |
| `lint_applet` (`tsc --noEmit`) | **PASS** | `0` TypeScript errors |
| `restart_dev_server` | **PASS** | Express server running cleanly on port `3000` |
| Unauthenticated `401` guards | **PASS** | `6/6` protected routes rejected (`/health`, `/platform`, `/control-centre`, `/settings`, `PATCH /features/:id`, `POST /features/:id/run`) |
| Admin password login | **PASS** | Bearer session issued |
| `GET /api/admin/advisor/health` | **PASS** | `200 no-store`, `backend=connected`, `provider=connected`, `storage=connected`, `model=gemini-3.5-flash-lite` |
| `GET /api/admin/advisor/platform/settings` | **PASS** | `200 no-store`, zero secrets/passwords leaked, `gsc=not_configured`, `carebot_init=false`, `6`-item readiness checklist |
| 19-feature registry & reports | **PASS** | `19` total (`17` active, `2` `config_required`: `ai-carebot`, `ai-gsc-performance`), `ai-lead-intelligence` runnable (`canRunFromHub: true`), `13` reports |
| Server-enforced Enable/Disable | **PASS** | Disabling `ai-content-strategy` blocked both hub run (`400`) and direct `/api/admin/advisor/strategy/refresh` (`400`); historical reports preserved (`13`); re-enabled cleanly (`200`) |
| Execution logging & attribution | **PASS** | Ran `ai-lead-intelligence`, `ai-content-strategy`, `ai-care-intelligence`, `ai-support-intelligence`, `ai-cross-module`, `ai-business-strategist` (local mode), and `POST /platform/chat` (`analysisType: 'audit_review'`). Verified `20` history entries with `startedAtIso`/`completedAtIso`/`durationMs` and `0` misattributions of `generate_strategy` as `ai-cross-module` |
| CareBot settings integration | **PASS** | `PUT /api/admin/carebot-config` reflected immediately in `GET /api/admin/advisor/platform/settings` (`initialised: true`, `enabled: true`); restored from backup |
| Report exports | **PASS** | `rep-audit-adv-2026-12-20-e2ff26a2` exported as CSV (`200 text/csv`, `1706B`) and Markdown (`200 text/markdown`, `1567B`, starts with `# `) |
| Live Gemini specialist chat | **PASS** | `200`, `mode=gemini`, `model=gemini-3.5-flash-lite`, `citations=2`; cache restored cleanly |
| `/api/cms/public` isolation | **PASS** | `200`, zero internal advisor/callLogs/featureToggles/secret fields exposed |
| Public canonical routes | **PASS** | `/`, `/contact/`, `/69admin/`, `/blog/`, `/services/`, `/about/` all returned `HTTP 200 text/html` |
| Live domain read-only probe | **CONFIRMED** | `https://wpcarepoint.co.uk/api/admin/auth/status` returned `HTTP 404 text/html` (static GitHub Pages host lacks Express backend) |
| Headless browser visual QA | **UNAVAILABLE** | `NO_BROWSER_BIN` in runtime container (no Playwright/Chromium binary installed); UI verified via compilation, strict TypeScript checking, and live API/route tests |

---

## 6. Remaining Blockers & Stage 3 Dependencies

1. **`ai-gsc-performance` (`config_required`):** Requires server-side Google Search Console credentials (`GSC_SITE_URL` and service account/access token env vars).
2. **`ai-carebot` (`config_required`):** Requires saving initial CareBot configuration via `/69admin → AI Advisor → Settings & Configuration` (or the CareBot tab).
3. **Production Express backend hosting (`wpcarepoint.co.uk`):** The live domain currently serves static GitHub Pages (`404 text/html` on `/api/admin/*`). Full AI Advisor execution on the live domain requires Stage 3 Node.js/Express deployment.
4. **Stage 3 Governance Gates:** `VER-04`–`VER-06` and `VER-18` remain `BLOCKED`; `VER-17` remains strictly `ON HOLD` (`Decision #72`). Stage 3 remains **`NOT READY / NOT AUTHORISED`**.
5. **Local Browser Binary:** `NO_BROWSER_BIN` prevents automated Playwright screenshot capture in this container.
