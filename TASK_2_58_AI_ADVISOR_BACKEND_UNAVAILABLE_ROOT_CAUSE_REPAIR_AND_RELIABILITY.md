# WPCP-P2.58-V01 — AI Advisor Backend Unavailable: Root Cause Investigation, Repair & Reliability Restoration

**Project:** WPCarePoint.co.uk Rebuild & Controlled Reopening  
**Stage:** Stage 2 — Design & Development (`IN PROGRESS — LOCAL DEVELOPMENT ONLY`)  
**Task ID:** `WPCP-P2.58-V01`  
**Date:** 2026-12-20  
**Status:** **COMPLETED LOCALLY (ROOT CAUSE CONFIRMED, RELIABILITY REPAIRED & VERIFIED; STAGE 3 `NOT READY / NOT AUTHORISED`)**  
**Decisions Preserved:** `#1–#75` verbatim (**no `Decision #76` created**)  
**Tasks Preserved:** `1.1–2.57` verbatim  
**`VER-17` Status:** Strictly `ON HOLD` (`Decision #72`)  
**Next Valid Task ID:** `WPCP-P2.59-V01`

---

## 1. Scope & Register Verification

Before editing any file, `PROJECT_STATUS.md` and `PROMPT_REGISTER.md` were checked and confirmed `WPCP-P2.57-V01` as the latest completed task and **`WPCP-P2.58-V01`** as the next valid registered Task ID.

Strict governance boundaries maintained:
- Preserved `Tasks 1.1–2.57` and `Decisions #1–#75` verbatim; no `Decision #76` created.
- Password-only Express backend authentication (`server/auth/adminPasswordAuth.ts`) and local JSON workspace storage (`server/admin/workspaceStore.ts`) preserved.
- Zero Firebase Auth, Google login, or Firestore restoration.
- Zero DNS, MX, SPF, DKIM, DMARC, email, hosting, or production deployment changes.
- `/contact/` remains email-only (`Decision #54`); zero automated emails/WhatsApp; recommendations remain approval-gated (`pending`-only).
- `VER-17` remains `ON HOLD`; Stage 3 remains `NOT READY / NOT AUTHORISED`.

---

## 2. Confirmed Root Cause(s)

### Primary Root Cause — Static Host With No Express Backend (User Screenshot)
The reported screenshot showed `https://wpcarepoint.co.uk/69admin/` displaying sidebar label `"Owner · Password Session"` and main card `"AI Advisor Backend Unavailable"` with `[Retry Connection]`.

- **Live read-only probe (before & after fix):**
  - `GET https://wpcarepoint.co.uk/api/admin/auth/status` (`Accept: application/json`) returned **`HTTP 404`** with **`Content-Type: text/html; charset=utf-8`** (GitHub Pages static HTML 404 page).
  - There is **no Node.js/Express backend deployed on `wpcarepoint.co.uk`** during Stage 2.
- **Why the UI was misleading:**
  - On static hosts, `fetchAdminAuthStatus()` silently fell back to `{ mode: 'static', configured: true }` and `loginAdminPassword()` issued `STATIC_ADMIN_TOKEN`.
  - The sidebar previously displayed `"Owner · Password Session"` even for static browser-only sessions.
  - `loadAiAdvisorSnapshot(STATIC_ADMIN_TOKEN)` threw `AdminBackendUnavailableError`, and the UI discarded its detailed message in favour of a generic `"AI Advisor Backend Unavailable"` banner.

### Secondary Reliability & Diagnostics Gaps (Confirmed in Local Codebase)
1. Neither `requestAdminJson` (`src/lib/adminService.ts`) nor `platformFetch` (`src/lib/advisorPlatformService.ts`) enforced `AbortController` request timeouts.
2. `platformFetch` did not classify network errors, timeouts, HTML-instead-of-JSON responses, malformed JSON, non-object JSON arrays, `403`, `429`, or `5xx` responses cleanly.
3. No dedicated `GET /api/admin/advisor/health` endpoint existed to separate **Express Backend**, **Authentication Session**, **Local Storage**, and **External AI Provider** health honestly.
4. `AdminDashboard.tsx` lacked in-flight deduplication refs for overlapping `refreshAdvisor` / `refreshPlatform` effects, and bootstrap polling could continue after repeated failures.
5. `AdminAiAdvisorPanel.tsx` cleared `questionInput` even when `onAskQuestion` threw an error.
6. `server/advisor/advisorPlatformEngine.ts` caught Gemini errors in `generateBusinessStrategy` and `askAdvisorPlatformChat` without running them through `redactSensitiveSecrets()`.
7. `requestAdminJson` and `platformFetch` checked `typeof payload !== 'object'` without `!Array.isArray(payload)`, allowing JSON array payloads to bypass the non-object validation check (caught during unit testing and fixed).

---

## 3. Files & Services Inspected

- `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`
- `/server.ts`
- `/server/advisor/advisorPlatformEngine.ts`
- `/server/advisor/advisorControlCentre.ts`
- `/server/care/careOperationsStore.ts` (`redactSensitiveSecrets`)
- `/src/types/advisorPlatform.ts`
- `/src/lib/adminService.ts`
- `/src/lib/advisorPlatformService.ts`
- `/src/components/admin/AdminDashboard.tsx`
- `/src/components/admin/AdminAiAdvisorPanel.tsx`
- `/src/components/admin/AdminAdvisorPlatformTab.tsx`
- `/public/assets/aistudio/image_714f3ea9.png` (user screenshot)
- Live endpoints on `http://127.0.0.1:3000` and read-only probe on `https://wpcarepoint.co.uk/api/admin/auth/status`

---

## 4. Exact Changes Made

1. **`/src/types/advisorPlatform.ts`**
   - Added `AdvisorHealthStatusCode`, `AdvisorErrorCode`, `AdvisorBackendHealthResponse`, and `AdvisorClientHealthState`.
2. **`/server/advisor/advisorPlatformEngine.ts`**
   - Added `getAdvisorBackendHealthSnapshot(deps, session)` returning separate `backend`, `auth`, `storage`, `provider`, and `summary` health objects with zero secrets, bearer tokens, PII, or filesystem paths.
   - Wrapped caught Gemini error messages in `redactSensitiveSecrets()` inside both `generateBusinessStrategy` and `askAdvisorPlatformChat`.
3. **`/server.ts`**
   - Imported `redactSensitiveSecrets` and `getAdvisorBackendHealthSnapshot`.
   - Mounted bearer-protected, `Cache-Control: no-store` **`GET /api/admin/advisor/health`**.
   - Wrapped `/api/admin/advisor/status` snapshot errors to return structured `503` with secret-redacted messages.
4. **`/src/lib/adminService.ts`**
   - Added `AdminDiagnosticErrorCode`, timeout constants (`ADMIN_DEFAULT_TIMEOUT_MS = 20_000`, `ADMIN_AI_ACTION_TIMEOUT_MS = 75_000`, `ADMIN_HEALTH_TIMEOUT_MS = 10_000`).
   - Enriched `AdminBackendUnavailableError` and added `AdminRequestError`, `createStaticModeAdvisorError`, `classifyAdminFetchFailure` (incl. raw `AbortError` → `timeout` / `504` and network `TypeError` → `backend_unreachable`), `runWithBoundedRetry` (max 2 retries with exponential backoff; never retries `401`, `403`, `static_host_no_backend`, `provider_config_missing`, or non-429 `4xx`), and `fetchWithAdminTimeout` (`AbortController` + `cache: 'no-store'`).
   - Added HTML-instead-of-JSON (`static_host_no_backend`), malformed JSON, and non-object/array JSON (`Array.isArray`) rejection in `requestAdminJson`.
   - Added `fetchAdvisorBackendHealth(token)`.
5. **`/src/lib/advisorPlatformService.ts`**
   - Updated `platformFetch` and `exportPlatformReportApi` with `isStaticAdminSession`, `createStaticModeAdvisorError`, `fetchWithAdminTimeout`, `ADMIN_AI_ACTION_TIMEOUT_MS` for long AI operations, HTML/malformed-JSON/array-JSON rejection, and `AdminRequestError` classification.
6. **`/src/components/admin/AdminAdvisorHealthPanel.tsx`** *(new)*
   - Created `getAdvisorHealthBadgeMeta()` and `AdminAdvisorHealthPanel` supporting:
     - `variant="recovery"`: honest diagnostic recovery card covering static browser mode, expired auth, timeout, invalid response, permission denied, and unavailable states with action buttons (`Retry Connection`, `Sign In Again`, `Refresh Health`), error code, safe diagnostic detail, timestamps, and latency.
     - `variant="inline"`: compact status bar separating **Backend**, **Auth**, **AI Provider**, and **Local Storage** health alongside latency, last OK/fail timestamps, `Refresh Health`, and provider notice banner.
7. **`/src/components/admin/AdminAdvisorPlatformTab.tsx`**
   - Added optional `onRetryLoad?: () => void` prop and `Retry Loading` button inside the `!snapshot` error card.
8. **`/src/components/admin/AdminAiAdvisorPanel.tsx`**
   - Wired `AdminAdvisorHealthPanel` for both disconnected (`recovery`) and connected (`inline`) views.
   - Passed `onRetryLoad` into `AdminAdvisorPlatformTab`.
   - Wrapped `handleAskSubmit` in `try/catch` so `questionInput` is preserved when a request fails.
9. **`/src/components/admin/AdminDashboard.tsx`**
   - Added `INITIAL_ADVISOR_HEALTH`, health/check/retry state, in-flight deduplication refs (`advisorInFlightRef`, `platformInFlightRef`, `healthInFlightRef`, `pollErrorCountRef`), `recordAdvisorFailureHealth`, `refreshAdvisorHealth`, deduplicated `refreshAdvisor`/`refreshPlatform`, polling halt after 2 consecutive failures, and bounded `retryAdvisorConnection`.
   - Updated sidebar session label to honestly show **`Static Browser Mode (No Server)`** when `sessionMode === 'static' || isStaticAdminSession(authToken)`.

---

## 5. Before vs After Connectivity

| Area | Before `WPCP-P2.58-V01` | After `WPCP-P2.58-V01` |
|---|---|---|
| `https://wpcarepoint.co.uk/69admin/` | Showed `"Owner · Password Session"` + generic `"AI Advisor Backend Unavailable"` | Honestly displays `"Static Browser Mode (No Server)"` + `static_host_no_backend` guidance explaining Express backend is not deployed on static host |
| `http://127.0.0.1:3000` health endpoint | None | `GET /api/admin/advisor/health` returns `200`, `no-store`, separated `backend`/`auth`/`storage`/`provider` statuses |
| Request timeouts | None (could hang indefinitely) | `AbortController` timeouts (`10s` health, `20s` standard, `75s` AI actions) |
| Error classification | Generic unavailable banner | Distinct codes: `static_host_no_backend`, `backend_unreachable`, `invalid_response`, `auth_expired`, `permission_denied`, `provider_config_missing`, `provider_error`, `timeout`, `rate_limited`, `server_error` |
| JSON validation | Accepted arrays `[...]` as objects | Rejects HTML, malformed JSON, `null`, primitives, and arrays |
| Retry behaviour | Unbounded manual retries / polling continued | `runWithBoundedRetry` (max 2 retries, backoff, skips `401`/`403`/static/`config_missing`/non-429 `4xx`); polling stops after 2 consecutive failures |
| Failed Q&A input | Cleared on error | Preserved inside input on error |
| Caught AI error strings | Raw error text could pass through | Passed through `redactSensitiveSecrets()` |

---

## 6. Authentication Verification (Local Express Backend)

- Unauthenticated requests returned **`HTTP 401`** on:
  - `/api/admin/advisor/health`
  - `/api/admin/advisor/status`
  - `/api/admin/advisor/platform`
  - `/api/admin/advisor/platform/control-centre`
- Invalid bearer token (`Bearer invalid_token_12345`) returned **`HTTP 401`** on all 4 endpoints above.
- Password login (`POST /api/admin/auth/login`) returned **`HTTP 200`**, `mode: "claimed"`.
- Valid bearer session on `GET /api/admin/advisor/health` returned **`HTTP 200`** with `Cache-Control: no-store`, `auth.status: "connected"`, `auth.mode: "claimed"`, and valid `expiresAtIso`.
- Secret leak scan on `/api/admin/advisor/health` and `/api/cms/public` confirmed zero API keys, bearer tokens, passwords, or filesystem paths.

---

## 7. AI Provider Verification (Live vs Mocked Separated)

### Live Backend / Provider Observations (`http://127.0.0.1:3000`)
- `GET /api/admin/advisor/health`: `provider.status: "connected"`, `providerName: "Google Gemini (@google/genai)"`, `configured: true`, `primaryModel: "gemini-3.5-flash-lite"`, `fallbackModel: "gemini-4-hydrogen"`, `lastSuccessfulCallIso: "2026-12-20T14:13:18.083Z"`, `lastFailedCallIso: null`.
- `GET /api/admin/advisor/status`: `geminiConfigured: true`, `latestReport.geminiStatus: "connected"`.
- `POST /api/admin/advisor/platform/chat`: `HTTP 200`, returned `session`, `reply`, `snapshot` (`model: gemini-3.5-flash-lite`).
- `POST /api/admin/advisor/platform/features/ai-cross-module/run`: `HTTP 200`.
- `POST /api/admin/advisor/platform/features/ai-content-strategy/run`: `HTTP 200`.

### Mocked Unit/Failure Verification (`src/lib/adminService.ts` + `server/care/careOperationsStore.ts`)
- Mocked `HTML 404` → `static_host_no_backend` (`PASS`)
- Mocked malformed JSON → `invalid_response` (`PASS`)
- Mocked JSON array `[1,2]` → `invalid_response` (`PASS`, after bug fix)
- Mocked `401` → `auth_expired` (`PASS`)
- Mocked `403` → `permission_denied` (`PASS`)
- Mocked `429` → `rate_limited` (`PASS`)
- Mocked `503` missing `GEMINI_API_KEY` → `provider_config_missing` (`PASS`)
- Mocked `502` → `server_error` (`PASS`)
- Mocked `AbortError` → `timeout` (`PASS`)

---

## 8. All 19 Registered AI Features

`GET /api/admin/advisor/platform` & `GET /api/admin/advisor/platform/control-centre` confirmed **`19` total features** (`17 active`, `2 config_required`), **`13` live reports**:

| # | Feature ID | Status | Module | Title |
|---|---|---|---|---|
| 1 | `ai-daily-audit` | `active` | SEO Intelligence | Daily AI SEO & Demand Audit |
| 2 | `ai-proposal-generator` | `active` | Approvals & Execution | Work Proposal Generator & Approval Queue |
| 3 | `ai-competitor-scan` | `active` | Research & Competitor Analysis | Live Competitor Gap Scanner |
| 4 | `ai-uk-research` | `active` | Research & Competitor Analysis | UK & Surrey Keyword Research |
| 5 | `ai-page-matrix` | `active` | SEO Intelligence | 31-Page SEO & Metadata Matrix |
| 6 | `ai-blog-plan` | `active` | Content Strategy | Blog Plan & Editorial Briefs |
| 7 | `ai-content-strategy` | `active` | Content Strategy | Content Strategy & Keyword Overlap Engine |
| 8 | `ai-conversion-intelligence` | `active` | Conversion Optimisation | Conversion Optimisation & Friction Audit |
| 9 | `ai-lead-intelligence` | `active` | Lead Intelligence | Lead Pipeline Intelligence |
| 10 | `ai-business-intelligence` | `active` | Business Intelligence | Unified Business Intelligence & Reports |
| 11 | `ai-gsc-performance` | **`config_required`** | SEO Intelligence | Google Search Console Performance Sync *(blocked from running: HTTP 400)* |
| 12 | `ai-automation-engine` | `active` | Smart Automation | Smart Automation Scheduler & Safety Lock |
| 13 | `ai-ask-advisor` | `active` | SEO Intelligence | Ask Advisor (Classic Q&A) |
| 14 | `ai-care-intelligence` | `active` | WordPress Care & Maintenance | WordPress Care & Maintenance Intelligence |
| 15 | `ai-support-intelligence` | `active` | Support Desk Intelligence | Support Desk Intelligence |
| 16 | `ai-cross-module` | `active` | Business Growth & Strategy | Cross-Module Reasoning & Predictive Insights |
| 17 | `ai-business-strategist` | `active` | Business Growth & Strategy | AI Business Strategist & Action Planner |
| 18 | `ai-platform-chat` | `active` | Technical Analysis | Multi-Turn AI Specialist Chat & Quality Gate |
| 19 | `ai-carebot` | **`config_required`** | Technical Analysis | CareBot Public Site Assistant Config *(blocked from running: HTTP 400)* |

---

## 9. Tests Executed & Actual Outcomes

- **Production Build (`compile_applet`):** **PASS** (`Build succeeded - the applet is compiled`).
- **TypeScript Validation (`lint_applet` / `tsc --noEmit`):** **PASS** (`0` errors).
- **Client Unit & Mock Fetch Suite (`15` tests via `esbuild` bundle of `src/lib/adminService.ts`):** **15/15 PASS** (after fixing `Array.isArray` check and raw `AbortError`/`TypeError` handling).
- **Secret Redaction Unit Test (`redactSensitiveSecrets`):** **PASS** (strips `AIza...` keys, Bearer JWTs, `api_key=...`, `password=...`).
- **Live Backend, Auth, Health, Cross-Module, Execution, Reports, Isolation & Public Regression Suite (`http://127.0.0.1:3000`, `server/.cache/` backed up & restored cleanly):**
  - `4×` unauthenticated/invalid-bearer `401` checks: **PASS**
  - Admin password login (`200`, `mode: claimed`): **PASS**
  - `GET /api/admin/advisor/health` (`200`, `no-store`, separated health, zero leaks): **PASS**
  - `GET /api/admin/advisor/status` (`200`): **PASS**
  - `GET /api/admin/advisor/platform` (`19` features: `17 active`, `2 config_required`): **PASS** *(initial script assertion checked `.status` instead of `.activationStatus`; confirmed `17 active`, `2 config_required` on second inspection)*
  - `GET /api/admin/advisor/platform/control-centre` (`19` features, `13` reports): **PASS**
  - `GET /api/admin/advisor/bi`, `/conversion`, `/strategy`, `/api/admin/care/overview`, `/api/admin/support/overview`: **5/5 PASS (`200`)**
  - `config_required` execution guards (`ai-gsc-performance`, `ai-carebot`): **2/2 PASS (`400`)**
  - Feature execution (`ai-cross-module`, `ai-content-strategy`) + `POST /api/admin/advisor/platform/chat`: **3/3 PASS (`200`)**
  - Report export (`rep-audit-adv-2026-12-20-e2ff26a2` CSV & Markdown): **PASS (`200`, `200`)**
  - Approval-gated queue check (`autoExecuted === 0`): **PASS**
  - Public CMS isolation (`GET /api/cms/public` leaks zero private data/secrets): **PASS**
  - Public route regression (`/`, `/services/`, `/blog/`, `/contact/`, `/sitemap.xml`, `/rss.xml`): **6/6 PASS (`200`)**
  - Read-only production probe (`GET https://wpcarepoint.co.uk/api/admin/auth/status`): **PASS (`404 text/html; charset=utf-8`)**

---

## 10. Remaining Configuration Requirements

1. **`wpcarepoint.co.uk` Full-Stack Hosting (Stage 3 Gate):** The live public domain currently runs static GitHub Pages with no Express backend. Full AI Advisor access on `wpcarepoint.co.uk/69admin` requires deploying the Node.js/Express backend during an authorised Stage 3 launch (alongside closing `VER-04`–`VER-06` and `VER-18`).
2. **Google Search Console (`ai-gsc-performance`):** Remains `config_required` until `GSC_SITE_URL` and GSC API credentials are configured on the Express server environment.
3. **CareBot (`ai-carebot`):** Remains `config_required` until its initial configuration is saved inside `/69admin → CareBot`.

---

## 11. Known Limitations

- **`NO_BROWSER_BIN`:** No Playwright/Chromium binary is installed in this container, so automated headless browser DOM rendering checks could not be executed. Verification used `compile_applet`, `tsc --noEmit`, live HTTP/API integration tests, and bundled unit/mock fetch tests.
- Live `wpcarepoint.co.uk` remains untouched and static until Stage 3 authorisation.

---

## 12. Rollback Instructions

To revert `WPCP-P2.58-V01` cleanly without affecting `Tasks 1.1–2.57`:
1. Remove `/src/components/admin/AdminAdvisorHealthPanel.tsx` and `/TASK_2_58_AI_ADVISOR_BACKEND_UNAVAILABLE_ROOT_CAUSE_REPAIR_AND_RELIABILITY.md`.
2. Restore the previous revisions of `/src/types/advisorPlatform.ts`, `/server/advisor/advisorPlatformEngine.ts`, `/server.ts`, `/src/lib/adminService.ts`, `/src/lib/advisorPlatformService.ts`, `/src/components/admin/AdminAdvisorPlatformTab.tsx`, `/src/components/admin/AdminAiAdvisorPanel.tsx`, and `/src/components/admin/AdminDashboard.tsx`.
3. Remove the `WPCP-P2.58-V01` status updates from `/PROJECT_STATUS.md` and `/PROMPT_REGISTER.md`.
4. Run `npm run lint`, `npm run build`, and restart the Express server.
