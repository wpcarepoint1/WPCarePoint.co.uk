# TASK 2.51 — AI Execution Verification, SEO Performance Intelligence & Recovery

**Task ID:** `WPCP-P2.51-V01`  
**Date:** `2026-12-18`  
**Stage:** Stage 2 — Design & Development  
**Status:** `COMPLETED LOCALLY` (build, TypeScript lint, dev server restart, and live end-to-end API/verification/rollback/conflict tests passed; frontend hosting not pushed; Stage 3 remains `NOT READY / NOT AUTHORISED`)  
**Previous Task:** `WPCP-P2.50-V01`  
**Next Valid Task ID:** `WPCP-P2.52-V01`  
**Governance:** `Tasks 1.1–2.50` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` strictly `ON HOLD`. `VER-04`–`VER-06` and `VER-18` remain `BLOCKED`.

---

## 1. Architecture Preservation

Strictly preserved `WPCP-P2.49-V01` and `WPCP-P2.50-V01`:

- Password-only Express authentication (`/server/auth/adminPasswordAuth.ts`, password unchanged).
- Local JSON workspace persistence (`/server/admin/workspaceStore.ts`).
- Bearer-protected `/api/admin/*` endpoints (`requireAdminPasswordSession`).
- Existing AI Advisor engine, 7-status recommendation lifecycle, separated approval vs execution workflow, 12-guide protection, automation, and activity logs.
- **Zero** restoration of Firebase Authentication, Google login, or Firestore.
- **Zero** new npm packages added.

---

## 2. Implemented Capabilities

### A. SEO Execution Verification
- `executeAdvisorProposal()` now captures **full `beforeState` and `afterState` snapshots** (including `addedFaqIds` for SEO FAQ inserts and `appliedTimestamp`).
- Immediately after writing to `/server/admin/workspaceStore.ts`, executions run `verifyStoredSeoChange()` or `verifyStoredBlogChange()` to compare every expected field against the actual persisted record.
- If storage verification fails, the execution is **not** marked completed — preventing false success notifications.
- Added `POST /api/admin/advisor/executions/:id/verify` (`verifyExecutionRecord()`) which re-verifies persisted store values **and** probes the loopback URL (`http://127.0.0.1:${PORT}${routePath}`, SSRF-safe) to check raw public HTML metadata. When raw HTML serves prerendered static defaults while CMS overrides hydrate client-side via `/api/cms/public`, it honestly reports `manual_required` (`spa-hydrated-override`) instead of fabricating a match.

### B. Before & After Comparison
- Added `buildSeoFieldDiffs()` generating structured `SeoFieldDiff[]` rows covering SEO Title, Meta Description, Canonical URL, Structured Data Schema, OpenGraph Title/Description, Internal Links, Content Optimisation Note, and Blog fields.
- Displayed as a readable **Before vs After** comparison table inside `AdvisorExecutionHistorySection` along with timestamp, actor, approver, proposal ID, execution ID, and per-check verification details.

### C. Safe Recovery & Rollback
- Added exact snapshot restore helpers to `/server/admin/workspaceStore.ts`: `restoreServerPageSeoSnapshot()`, `restoreServerBlogSnapshot()`, and `removeServerFaqsByIds()` (removes newly created overrides/blogs/FAQs when `previousDoc === null`, otherwise restores exact prior record).
- Added `annotateRollbackEligibility()` preventing unsafe rollbacks when:
  - the record is already a rollback record or failed/improvement record,
  - the record has already been rolled back,
  - a newer completed execution modified the same target,
  - unrelated newer manual SEO/blog edits changed `updatedAt` after `appliedTimestamp`, or
  - the target record was manually deleted.
- Added `POST /api/admin/advisor/executions/:id/rollback` requiring explicit `confirmRollback: true` (`HTTP 400` otherwise, `HTTP 409` on conflict/duplicate), restoring the prior snapshot, verifying restoration, updating proposal history (`execution-rolled-back`), and recording activity (`execution-rollback` or `rollback-blocked`).
- Inline UI confirmation (never `window.confirm`) with optional rollback reason inside `/69admin` AI Advisor.

### D. SEO Performance Intelligence
- Built `buildSeoPerformanceIntelligence()` powering the new **`Performance & GSC`** tab (`AdminAdvisorIntelligenceTab.tsx`):
  - Historical audit score progression and deltas (`Overall`, `Google SEO`, `AI / LLM Rank`, `UX & Vitals`, `UK Local Ready`).
  - Technical SEO issue tracker classifying issues as `new`, `persistent`, or `resolved` with filters.
  - Page-level improvement and verification history.
  - Content, internal linking, and keyword/competitor-gap progress summaries.
  - Explicit Data Integrity Notice separating completed implementations from actual external search performance.

### E. Optional Google Search Console Integration (Server-Side Only)
- Created `/server/advisor/searchConsoleService.ts` using built-in `node:crypto` RS256 JWT assertion (`GSC_SERVICE_ACCOUNT_JSON`) or `GSC_ACCESS_TOKEN` plus `GSC_SITE_URL` documented in `/.env.example`.
- Added bearer-protected `GET /api/admin/advisor/gsc/status` and `POST /api/admin/advisor/gsc/sync`.
- Stores historical snapshots at `0o600` in `/server/.cache/gsc-history.json`, redacts tokens/keys from any error text, never exposes secrets to the frontend, and gracefully reports `not_configured` with zero fabricated metrics when credentials are unset.

### F. AI Recommendation Quality & Execution Monitoring
- Added `enrichProposalQuality()` separating **`Verified Facts`** vs **`AI Suggestions`**, plus `Expected Benefit`, `Limitations`, and `previouslyCompletedContext` warning for targets with prior completed/rejected proposals.
- Added `buildExecutionMonitoringMetrics()` displayed in **Automation & Logs** (`totalAttempts`, `successfulExecutions`, `failedExecutions`, `pendingApprovals`, `totalRollbacks`, `manualVerificationRequired` / `partialVerifications`, and latest audit/competitor/keyword/performance timestamps).

---

## 3. Files Created & Updated

**Created:**
- `/server/advisor/searchConsoleService.ts`
- `/server/advisor/advisorIntelligenceHelpers.ts`
- `/src/components/admin/AdminAdvisorIntelligenceTab.tsx`
- `/TASK_2_51_AI_EXECUTION_VERIFICATION_SEO_PERFORMANCE_AND_RECOVERY.md`

**Updated:**
- `/.env.example`
- `/src/types/aiAdvisor.ts`
- `/server/admin/workspaceStore.ts`
- `/server/advisor/aiAdvisorEngine.ts`
- `/server.ts`
- `/src/lib/adminService.ts`
- `/src/components/admin/AdminAdvisorExtras.tsx`
- `/src/components/admin/AdminAiAdvisorPanel.tsx`
- `/src/components/admin/AdminDashboard.tsx`
- `/PROJECT_STATUS.md`
- `/PROMPT_REGISTER.md`

---

## 4. Verification Results

- **`compile_applet`:** PASS
- **`lint_applet` (`tsc --noEmit`):** PASS
- **`restart_dev_server`:** PASS
- **Live End-to-End API Checks (`http://127.0.0.1:3000`):**
  1. Unauthenticated `401` on `/executions/:id/verify`, `/executions/:id/rollback`, `/gsc/status`, `/gsc/sync`: **PASS**
  2. Admin password login: **PASS**
  3. Snapshot enrichment (`performanceIntelligence`, `executionMonitoring`, `searchConsole: not_configured`, `verifiedFacts`/`aiSuggestions`/`expectedBenefits`/`limitations`): **PASS** (`17` proposals)
  4. GSC status & sync safe handling with zero fabricated metrics: **PASS**
  5. Full SEO execute → stored verification (`verified`) → `fieldDiffs` delta → `approvedBy`: **PASS**
  6. Re-verify endpoint + loopback HTML check (`manual_required` / `spa-hydrated-override`, honest result): **PASS**
  7. Rollback without `confirmRollback` (`400`) → confirmed rollback with restoration verification (`verified`) → duplicate rollback blocked (`409`): **PASS**
  8. Newer manual SEO edit rollback conflict protection (`409`): **PASS**
  9. Pre-test workspace and advisor store cleanly restored afterward.

---

## 5. Governance & Remaining Boundaries

- **No** Firebase Auth, Google login, or Firestore restored.
- **No** fabricated SEO rankings, traffic, clicks, impressions, CTR, or Search Console metrics.
- **No** DNS, email, hosting, built-in Markdown guide, canonical route, or production deployment changes.
- `VER-17` remains `ON HOLD`; `VER-04`–`VER-06` and `VER-18` remain `BLOCKED`; Stage 3 remains `NOT READY / NOT AUTHORISED`.
- **Next Valid Task ID:** `WPCP-P2.52-V01`.
