# TASK 2.50 — AI Advisor Approval, SEO Execution & Automation (`WPCP-P2.50-V01`)

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** Stage 2 — Design & Development  
**Task ID:** `WPCP-P2.50-V01`  
**Completed Date:** 2026-12-18  
**Governance Status:** Completed Locally (`Decisions #1–#75` & `Tasks 1.1–2.49` preserved verbatim; **no `Decision #76` created**; `VER-17` strictly `ON HOLD`; `VER-04`–`VER-06` & `VER-18` remain `BLOCKED`; Stage 3 `NOT READY / NOT AUTHORISED`; **next valid Task ID: `WPCP-P2.51-V01`**).

---

## 1. Architecture Preservation (`WPCP-P2.49-V01`)

Strictly preserved the owner-confirmed `WPCP-P2.49-V01` architecture:
- Password-only admin authentication (`/server/auth/adminPasswordAuth.ts`, unchanged stored password/hash).
- Express backend (`/server.ts`) with bearer-protected `/api/admin/*` endpoints.
- Local JSON workspace persistence (`/server/admin/workspaceStore.ts`).
- Existing AI Advisor engine, audit scripts, competitor scanning, keyword research, and admin UI.
- **Zero** restoration of Firebase Auth, Gmail/Google login, Firestore admin auth, or Firestore admin data storage.

---

## 2. Implemented Capabilities

### A. Recommendation Lifecycle Management
- Full 7-status proposal lifecycle: `new`, `pending`, `approved`, `rejected`, `in_progress`, `completed`, `failed` (legacy `dismissed` normalised seamlessly to `rejected`).
- Categorisation across `SEO`, `Content`, `Technical SEO`, `Performance`, and `UX`, plus `potentialImpact` (`High`/`Medium`/`Low`), `supportingEvidence`, and `dedupeKey` duplicate warnings.
- Historical proposals preserved (cap raised to 60 proposals and 120 activity log entries).

### B. Human Approval Workflow
- Strict separation between **approval** and **execution**.
- Supports approve, reject (with optional inline reason), edit before approval, submit for review (`new`/`rejected` → `pending`), administrator actor recording (`approvedBy`, `rejectedBy`, `executedBy`), and expandable `approvalHistory` audit trail.
- Explicit inline execution confirmation in UI (`confirmExecution: true` enforced server-side) — **zero** `window.confirm` / `window.alert` dialogs.
- Duplicate execution prevention (blocks `completed` and `in_progress` executions with HTTP `409`).

### C. Controlled SEO Execution Engine
- Executes approved SEO proposals against `workspaceStore.ts` with strict validation (`validateSeoExecutionInput`): meta titles, meta descriptions, canonical URLs, internal links, deduplicated FAQ items, structured data types, and content optimisation notes.
- Stores before/after `executionSnapshot` and persistent `executionHistory` records (cap 80).
- Failed executions transition to `failed` with error details and explicit **Retry Execution** support.

### D. AI Blog Draft Workflow & Built-In Guide Protection
- Extended editable blog proposals with `focusKeywords`, `internalLinkSuggestions`, `faqSuggestions`, and `overwriteProtected`.
- Protects all 12 built-in Markdown guides in `/content/blog/` from accidental overwrite (`getBuiltInBlogSlugs`) unless explicitly confirmed via `allowOverwriteBuiltIn: true`.
- Supports executing approved blog proposals either as `draft` or `published`.

### E. Competitor Research History & Diff Comparison
- Persists up to 12 competitor scans (`competitorScanHistory`).
- Computes diff between latest and previous scans (`cosineDelta`, `reachableDelta`, `addedGapTerms`, `resolvedGapTerms`, `changedCompetitors` word count / AI score / schema additions & removals).
- Applies a 10-minute duplicate scan guard with an explicit **Force Rescan** override (`{ force: true }`).

### F. Keyword Research History & Cannibalisation Intelligence
- Persists up to 12 UK & Surrey keyword research reports (`ukResearchHistory`).
- Organises keyword clusters across `Surrey`, `London & South East`, `England`, and `UK`, maps keywords to canonical routes with verified first-party view counts where available, and flags potential keyword cannibalisation (`high` / `medium`).
- Displays an explicit `dataBoundaryNotice`: zero fabricated search volumes, ranking positions, or organic traffic estimates.

### G. Scheduled Automation & Reliability
- Configurable automation settings (`dailyAuditEnabled`, `competitorScanEnabled` + interval hours, `keywordResearchEnabled` + interval hours, `autoProposalGenerationEnabled`, `maxRetries`).
- Tracks all 5 jobs (`dailyAudit`, `competitorScan`, `keywordResearch`, `proposalSync`, `dailyReport`) with status, timestamps, next due, attempts, retries, duration, last error, and summary.
- Includes overlap lock, bounded retries (`runWithBoundedRetry`), manual **Run Due Jobs**, and **Force Full Cycle**.
- Automation never publishes live content or modifies public SEO settings without human approval.

### H. Activity, Approval & Error Logs
- Filterable logs (`all`, `success`, `warning`, `error`, `info`) displaying UK timestamps, actor, action type, related proposal ID, retry counts, and error messages.

---

## 3. Changed & Added Files

- `/src/lib/adminTypes.ts` — extended `PageSeoDoc` with `canonicalUrl`, `internalLinks`, `contentOptimizationNote`, `appliedProposalId`.
- `/src/types/aiAdvisor.ts` — expanded lifecycle, execution, history, keyword intelligence, and automation types.
- `/server/admin/workspaceStore.ts` — validated & persisted extended `PageSeoDoc` fields.
- `/server/advisor/advisorWorkflowHelpers.ts` *(new)* — pure helpers for proposal annotation, dedupe, validation, 12-guide protection, scan diff, keyword intelligence, and bounded retries.
- `/server/advisor/aiAdvisorEngine.ts` — lifecycle, separated execution, retry, history persistence, dedupe window, and automation scheduler.
- `/server.ts` — added bearer-protected `/api/admin/advisor/*` routes (`/status`, `/execute`, `/retry`, `/reject`, `/automation`, `/automation/run-cycle`, updated `/competitors/scan`, `PATCH /proposals/:id`, `/approve`, `/dismiss` alias).
- `/src/lib/adminService.ts` — typed client functions for all new endpoints.
- `/src/components/admin/AdminAdvisorExtras.tsx` *(new)* — modular UI components for execution history, competitor diff/history, keyword intelligence/cannibalisation, and Automation & Logs tab.
- `/src/components/admin/AdminAiAdvisorPanel.tsx` — 7-status + category filters, separated Approve vs Execute confirmation UX, inline rejection reason, SEO/blog field editors, built-in guide warnings, Force Rescan, and new Automation & Logs tab.
- `/src/components/admin/AdminDashboard.tsx` — wired all new handlers, busy states, and updated pending/new badge count.
- `/TASK_2_50_AI_ADVISOR_APPROVAL_EXECUTION_AND_AUTOMATION.md` *(new)*, `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`.

---

## 4. Verification Results

- `compile_applet`: **PASS** (`Build succeeded - the applet is compiled`).
- `lint_applet` (`tsc --noEmit`): **PASS** (`0` TypeScript errors).
- Dev server restarted via `restart_dev_server` (`http://localhost:3000`).
- Live API verification against `http://localhost:3000`:
  - All 6 new endpoints (`execute`, `reject`, `retry`, `status`, `automation`, `automation/run-cycle`) return **`HTTP 401`** when unauthenticated.
  - Admin password login succeeds (`mode: 'claimed'`).
  - `GET /api/admin/advisor/status` returns `proposals: 13`, `builtInBlogSlugs: 12`, `competitorScanHistory: 1`, `ukResearchHistory: 1`, `executionHistory: 0`, `automationJobs: 5`, `hasKeywordIntelligence: true`, `hasAutomationConfig: true`.
  - Proposals include `category`, `potentialImpact`, `dedupeKey`, and `approvalHistory`.
  - `POST /api/admin/advisor/proposals/:id/execute` returns **`HTTP 400`** without `confirmExecution: true`.
  - `POST /api/admin/advisor/proposals/:id/execute` returns **`HTTP 409`** for unapproved proposals.
  - `PUT /api/admin/advisor/automation` persists changes and restores cleanly.

---

## 5. Outstanding Dependencies & Boundaries

- GitHub push / hosting deployment, DNS/email/MX recovery (`VER-17` remains `ON HOLD`), legal/tax advisor inputs (`VER-04`–`VER-06`), and Hostinger migration (`VER-18`) remain untouched and outside this task scope.
- External search volumes, keyword rankings, and organic traffic positions remain unconfigured and intentionally excluded (zero fabricated metrics).
- `Decision #76` was **not** created; Stage 3 remains **not started / not authorised**.
