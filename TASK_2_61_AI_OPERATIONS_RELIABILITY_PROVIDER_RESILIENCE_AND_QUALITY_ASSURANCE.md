# TASK 2.61 — AI Operations Reliability, Provider Resilience & End-to-End Quality Assurance (`WPCP-P2.61-V01`)

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 — Design & Development ONLY  
**Task ID:** `WPCP-P2.61-V01`  
**Status:** `COMPLETED LOCALLY` (Stage 3 remains **`NOT READY / NOT AUTHORISED`**; `VER-17` strictly **`ON HOLD`**; `Decisions #1–#75` preserved verbatim — **no `Decision #76` created**)  
**Date:** `2026-12-21`  
**Next Valid Task ID:** `WPCP-P2.62-V01`

---

## 1. Governance & Scope Confirmation

- Verified `PROJECT_STATUS.md`, `PROMPT_REGISTER.md`, and `TASK_2_60_AI_ADVISOR_FULL_ACTIVATION_AND_AUTONOMOUS_INTELLIGENCE.md`: `WPCP-P2.60-V01` was recorded as `COMPLETED LOCALLY` and `WPCP-P2.61-V01` was confirmed as the exact next valid Stage 2 task ID with zero conflict.
- Preserved password-only Express authentication, bearer-token-protected admin routes, local JSON workspace storage, and email-only `/contact/` (`Decision #54`).
- Zero Firebase Auth, Google login, Firestore restoration, DNS/MX/SPF/DKIM/DMARC changes, email configuration changes, hosting migrations, production deployments, or external browser downloads performed.

---

## 2. Key Architectural Improvements

### A. Shared AI Provider Resilience Layer (`/server/advisor/providerResilience.ts`)
- Built a unified resilience module classifying failures into permanent (`config_missing`, `auth_error`, `permission_denied`, `validation_error`, `cancelled`) vs transient (`rate_limited`, `temporarily_unavailable`, `timeout`, `upstream_error`) categories (plus `unknown`).
- Added bounded exponential backoff with jitter (`computeBackoffDelayMs`), respecting HTTP `Retry-After` headers (seconds, HTTP date, or message hint) capped at `12_000ms`.
- Added `AbortController`-based timeouts and external caller `AbortSignal` cancellation without dangling rejections.
- Added `redactProviderText` stripping Google API keys (`AIza...`), `Bearer` tokens, URL query keys, `cookie`/`authorization` headers, and `<untrusted_project_data>` prompt context blocks.
- Persists bounded call telemetry (cap `60`, atomic `.tmp` rename to `server/.cache/ai-provider-telemetry.json`) recording `provider`, `model`, `operation`, `durationMs`, `retryCount`, `status`, `category`, `statusCode`, and redacted error message.
- Fixed an event-loop timer bug discovered during regression testing: removed `.unref?.()` from active awaited timeout/backoff timers (timers are always cleared in `finally`/`onAbort`, preventing standalone workers from exiting silently before timeout/retry fires).
- Wired into:
  - `/server/advisor/aiAdvisorEngine.ts` (`tryOptionalGoogleSearchGrounding` & `runResilientAdvisorInteraction`, preserving approved `gemini-3.5-flash-lite` and `gemini-4-hydrogen` models, stopping immediately on non-transient/config/auth/cancelled errors, and throwing `ResilientProviderError` honestly on failure without faking success).
  - `/server/carebot/geminiClient.ts` (replaced ad-hoc `withBackoff` with `executeWithProviderResilience` for embeddings and structured CareBot replies).
  - `/server/advisor/advisorPlatformEngine.ts` (`getAdvisorHealthSnapshot` enriched using `getProviderResilienceSnapshot()` and `classifyProviderError()`).

### B. Queue, Scheduler & Lockfile Hardening (`/server/advisor/aiOperationsEngine.ts`)
- Added `ALLOWED_JOB_TRANSITIONS` and `transitionJobState()` enforcing atomic legal transitions (`pending` / `queued` / `running` / `retrying` / `completed` / `failed` / `cancelled`) so terminal jobs cannot jump back to active states and jobs never remain stuck `running`.
- Implemented bounded transient retry execution inside `pumpQueue()` honoring `maxRetries` on retryable errors only: persists `'retrying'`, `retryAfterIso`, `lastFailureCategory`, and redacted error; waits abortable backoff (`activeRetryAborters`); aborts retry sleep immediately upon cancellation so zero subsequent attempts run.
- Added cross-instance file lock (`server/.cache/ai-operations.lock`) via atomic `fs.openSync(..., 'wx')` (`O_CREAT | O_EXCL`) with token-checked release, stale TTL (`120_000ms`), and dead-PID takeover.
- Updated `recoverOperationsStateOnBoot()` to recover **both** orphaned `'running'` and `'retrying'` jobs as `'failed'` with clear restart messages and cleared `retryAfterIso`.
- Exported `runOperationsSchedulerTick()` with missed-job cap `MAX_DUE_PER_TICK = 3` (oldest due first), skipping paused, disabled, or locked runs.
- Enriched `getAiOperationsSnapshot()` with real record-based metrics: `retryingJobs`, `averageDurationMs`, `lastFullWebsiteAnalysisIso`, `engineHealth` (`healthy | degraded | unavailable`), `schedulerLocked`, `recentFailurePatterns` (grouped by redacted category), and `providerResilience` summary.

### C. Non-Overlapping Dashboard Polling & Observability UI
- `/src/types/aiOperations.ts`: added `'retrying'` job status, `retryAfterIso`, `lastFailureCategory`, and enriched metrics/provider resilience fields.
- `/src/components/admin/AdminDashboard.tsx`: added `operationsInFlightRef` and `operationsPollErrorsRef` (stops after 2 consecutive failures) and changed the polling `useEffect` dependency from the whole `operationsSnapshot` object to a derived boolean `hasActiveOperationsJob`.
- `/src/components/admin/AdminAdvisorOperationsPanel.tsx`: added `'retrying'` badge styling, Cancel button on `'retrying'` jobs, `Retrying` KPI tile, and **AI Provider Resilience**, **Queue & Scheduler Lock**, and **Failure Patterns** observability cards.

---

## 3. Verification Results

- **Build & Type Check:** `compile_applet` (`vite build`) succeeded; `lint_applet` (`tsc --noEmit`) passed with `0` errors.
- **Dev Server:** Restarted cleanly on port `3000` serving patched `WPCP-P2.61-V01` code.
- **Automated Regression & Security Suite (`21/21` checks PASSED; `server/.cache/` backed up & restored cleanly):**
  - Provider error classification (permanent vs transient, `401`, `403`, `400`, `429` + `Retry-After`, `503`, `timeout`, `cancelled`) — **PASS**
  - Secret/token/cookie/`<untrusted_project_data>` redaction — **PASS**
  - Exponential backoff jitter bounds & `Retry-After` cap (`12_000ms`) — **PASS**
  - `503` transient recovery via retry and honest `ResilientProviderError` exhaustion — **PASS**
  - Permanent `401` zero-retry stop & caller `AbortSignal` cancellation — **PASS**
  - `AbortController` timeout triggering cleanly (caught & fixed `.unref()` timer bug) — **PASS**
  - Cross-instance lockfile exclusion, token-safe release, & dead-PID stale lock takeover — **PASS**
  - Startup crash recovery for both orphaned `running` and `retrying` jobs — **PASS**
  - Atomic transition matrix (`ALLOWED_JOB_TRANSITIONS`) — **PASS**
  - Queue dedupe, sequential execution, transient retry -> `completed`, permanent fail -> zero retries, cancel queued, manual retry — **PASS**
  - Active cancellation during `'retrying'` backoff sleep aborts retry cleanly (`retryCancelAttempts === 1`) — **PASS**
  - Scheduler pause/resume/disable & `MAX_DUE_PER_TICK = 3` backlog cap — **PASS**
  - All `11/11` `/api/admin/advisor/operations*` endpoints return `HTTP 401` + `Cache-Control: no-store` for missing, invalid, and expired Bearer tokens — **PASS**
  - `/api/cms/public` isolation (no private operations/secrets/hash data exposed) — **PASS**
  - Competitor SSRF rejection (`127.0.0.1`, `169.254.169.254`, `10.0.0.1`, `localhost:3000`, `file://`, `192.168.1.1`) — **PASS**
  - Approval-gated recommendations created strictly as `status: 'pending'` & CSV formula-injection neutralization (`=`, `+`, `-`, `@`) — **PASS**
  - Authoritative 19-feature registry keeps `ai-gsc-performance` and `ai-carebot` accurately marked `CONFIG_REQUIRED` — **PASS**
  - Python engine `audit` & `deep_operations` modes return valid JSON, scores, and `0..100` integer `overlapScore` — **PASS**
  - All `8` canonical public routes return `HTTP 200` on `http://127.0.0.1:3000` — **PASS**
  - Live read-only check on `https://wpcarepoint.co.uk/api/admin/advisor/operations` returns `HTTP 404 text/html` (static GitHub Pages host — unchanged) — **PASS**
- **Real Playwright Headless Chromium Visual QA** (using pre-installed local binary `/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell` + `playwright-core`, zero external downloads):
  - Tested `5` routes (`/`, `/services/`, `/blog/`, `/contact/`, `/69admin/`) × `3` viewports (`1440×900`, `768×1024`, `390×844`) = **`15/15` PASSED** (`status: 200`, `overflow: false`, `0` console errors, `0` page errors).
  - Visually inspected desktop & mobile screenshots for `/`, `/contact/` (email-only per Decision `#54`), and `/69admin/` (`Admin Sign In` password gate rendered cleanly).
  - **Honest Limitation:** Authenticated `/69admin/` AI Advisor tabs could not be clicked through live in Chromium because the owner's hashed administrator password is kept private inside `server/.cache/` (never read, printed, or reset).

---

## 4. Remaining Configuration & External Limitations

- **`ai-gsc-performance`** remains `CONFIG_REQUIRED` until Google Search Console credentials are configured.
- **`ai-carebot`** remains `CONFIG_REQUIRED` until CareBot is configured and saved.
- **Static Production Host (`wpcarepoint.co.uk`):** Returns `HTTP 404 text/html` on `/api/admin/*` because it is served from static GitHub Pages without a Node.js/Express backend. Express backend hosting remains a Stage 3 dependency.
- **External Provider Availability:** Upstream Gemini transient `503` / quota errors remain handled honestly as recoverable failures (`retrying` -> `failed` on exhaustion) with zero fabricated success responses.
- **Temporary QA files:** Removed completely after verification.
