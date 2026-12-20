# WPCP-P2.57-V01 — Advanced AI Advisor Intelligence, Cross-Module Reasoning & Smart Business Automation Platform

**Date:** 2026-12-20  
**Stage:** Stage 2 — Design & Development ONLY (`COMPLETED LOCALLY`)  
**Task ID:** `WPCP-P2.57-V01`  
**Implementation Location:** Existing `/69admin` Admin Dashboard → **AI Advisor → Intelligence Hub**  
**Next Valid Task ID:** `WPCP-P2.58-V01`

---

## 1. Executive Summary

`WPCP-P2.57-V01` expands the existing `/69admin` **AI Advisor** into a central cross-module intelligence workspace while strictly preserving the `WPCP-P2.49`–`P2.56` password-only Express backend, local JSON persistence, human-approval governance, and zero-Firebase architecture.

The new **Intelligence Hub** sub-tab connects read-only operational context from 16 internal sources across SEO, Content Strategy, Keyword & Competitor Research, Conversion Audits, Business Intelligence, Lead Pipeline aggregates, Care & Maintenance Operations, Support Desk aggregates, Internal Knowledge Base, and Automation/Approval history—while keeping all raw client PII and secrets strictly out of AI prompts and public endpoints.

---

## 2. Preserved Governance & Architecture Boundaries

- **Tasks `1.1–2.56` & Decisions `#1–#75`:** Preserved verbatim.
- **No `Decision #76` created.**
- **Stage 3:** Not started / remains `NOT READY / NOT AUTHORISED`.
- **`VER-17`:** Remains strictly `ON HOLD` (per Decision `#72`).
- **`VER-04`–`VER-06` & `VER-18`:** Remain `BLOCKED`.
- **Authentication & Storage:** Password-only Express backend (`server/auth/adminPasswordAuth.ts`) + atomic local JSON store (`/server/.cache/advisor-platform-store.json`, `0o600`). Zero Firebase Auth, Google login, Firestore, or alternate database.
- **Public Site & Contact Policy:** `/contact/` remains email-only per Decision `#54`. Zero DNS, MX/SPF/DKIM/DMARC, email provider, hosting, or production changes.
- **Automation & Messaging:** Zero automatic website modifications, zero automatic ticket closures, zero automatic emails, and zero WhatsApp messages. All AI recommendations enter the existing Approval Queue strictly as `pending`.

---

## 3. Files Created & Updated

### Created
- `/src/types/advisorPlatform.ts` — Domain types covering epistemic labels, 8 unified specialist roles, 16-source `IntelligenceContextSummary`, `CrossModuleInsight`, 15-field `BusinessStrategyDoc`, `ActionPlanDoc`, `PredictiveWarningItem`, `CentralResearchEntryDoc`, multi-turn `AdvisorChatSession`, `ProjectMemoryDoc`, `RecommendationQualityAssessment`, `SmartAutomationBlueprint`, `AiMonitoringSnapshot`, and `AdvisorPlatformSnapshot`.
- `/server/advisor/advisorPlatformEngine.ts` — Atomic local JSON persistence, 30s TTL context cache with explicit invalidation, 16-source aggregator with partial-failure resilience, prompt-injection & secret sanitization, evidence-backed cross-module reasoning, predictive issue classification, 15-field business strategist (Gemini callback + deterministic local fallback), smart action planner with mandatory override reasons, central research centre, multi-turn contextual AI chat, credential-blocking project memory CRUD, internal recommendation quality control, queue-only smart automation blueprints, and honest AI monitoring metrics.
- `/src/lib/advisorPlatformService.ts` — Bearer-authenticated client API wrappers reusing `AdminUnauthorizedError`.
- `/src/components/admin/AdminAdvisorPlatformTab.tsx` — Responsive WPCarePoint-branded Intelligence Hub UI (`#003b4f`, `#00749c`, `#00b2d4`, `#f7f9fa`, `#2e2e2e`, `#57626c`) with 8-role specialist switcher and 10 sections (`Command Centre`, `Business Strategist`, `Cross-Module`, `Action Planner`, `Predictive Insights`, `Research Centre`, `AI Chat`, `Project Memory`, `Quality Control`, `AI Monitoring`).
- `/TASK_2_57_ADVANCED_AI_ADVISOR_INTELLIGENCE_CROSS_MODULE_REASONING_AND_SMART_AUTOMATION.md` — This completion report.

### Updated
- `/src/types/aiAdvisor.ts` — Added `'platform-recommendation-queued'` and `'platform-strategy-generated'` to `AdvisorActivityLogEntry['actionType']`.
- `/server/advisor/aiAdvisorEngine.ts` — Exported `getPlatformModelNames()`, `runPlatformGeminiSynthesis()` (reusing existing `@google/genai` client & resilient interaction runner), and `queuePlatformRecommendationProposal()` (strictly `pending`, deduplicated, activity-logged). Fixed proposal category/area literals to match canonical unions.
- `/server.ts` — Mounted 13 bearer-protected, rate-limited `/api/admin/advisor/platform/*` endpoints.
- `/src/components/admin/AdminAiAdvisorPanel.tsx` — Added `Intelligence Hub` (`platform`) sub-tab alongside all 12 preserved AI Advisor sub-tabs.
- `/src/components/admin/AdminDashboard.tsx` — Connected snapshot loading, refresh, and mutation handlers inside `activeTab === 'advisor'`.
- `/PROJECT_STATUS.md` & `/PROMPT_REGISTER.md` — Recorded `WPCP-P2.57-V01` completion without altering prior tasks or decisions.

---

## 4. API Endpoints Added (All Bearer-Protected & `no-store`)

1. `GET /api/admin/advisor/platform`
2. `POST /api/admin/advisor/platform/context/refresh`
3. `POST /api/admin/advisor/platform/strategies/generate` *(40 req/min rate limit)*
4. `PATCH /api/admin/advisor/platform/strategies/:id`
5. `POST /api/admin/advisor/platform/strategies/:id/to-plan`
6. `POST /api/admin/advisor/platform/plans`
7. `PATCH /api/admin/advisor/platform/plans/:id`
8. `POST /api/admin/advisor/platform/research`
9. `POST /api/admin/advisor/platform/chat` *(40 req/min rate limit)*
10. `POST /api/admin/advisor/platform/memory`
11. `PATCH /api/admin/advisor/platform/memory/:id`
12. `POST /api/admin/advisor/platform/quality/validate`
13. `POST /api/admin/advisor/platform/recommendations/queue`

---

## 5. Key Capabilities & Security Safeguards

- **Epistemic Transparency:** Every card and source separates `Verified Data`, `Recorded Activity`, `Historical Record`, `AI Interpretation`, and `Missing / Unavailable`. Low historical data (<10 operational records) produces an explicit low-confidence disclaimer rather than fake forecasts.
- **Zero-PII & Secret Protection:** Aggregated Lead and Support metrics strip names, emails, and internal notes before entering AI context. Untrusted text is sanitized for secret patterns and instruction-override phrases (`promptInjectionNeutralized` counter). Project Memory refuses credentials/API keys/passwords (`HTTP 400`).
- **Human-Approval & Quality Gating:** Recommendation quality control evaluates evidence, duplicates, freshness, fabricated ranking/revenue guarantees, Decision `#54` conflicts, and secret safety. Hard violations return `overallVerdict: 'block'` and cannot be queued (`HTTP 400`). Compliant drafts enter the existing Approval Queue strictly as `pending`.
- **Honest AI Provider Monitoring:** Reports configured Gemini status (`GEMINI_API_KEY` present = `true`), primary/fallback model names, measured request counts/durations, failure counts, and honest `null` values where token/cost telemetry is unavailable from the provider.

---

## 6. Verification Summary

- **Compilation & Type Check:** `compile_applet` (succeeded) and `lint_applet` (`tsc --noEmit`, exit code `0`).
- **Live Verification (`http://127.0.0.1:3000`, `.cache/` backed up & restored cleanly):** **29/29 checks passed**:
  - `13× HTTP 401` on unauthenticated requests and `13× HTTP 401` on invalid bearer tokens.
  - Admin password login (`200`), initial snapshot (`200`, 16 sources, 8 specialists, Gemini configured `true`, zero secrets leaked).
  - Context refresh (`cacheHit: false`) followed by cached read (`cacheHit: true`).
  - 15-field strategy generation (`201`, `deterministic_local`), archive update (`200`), conversion to `Awaiting Approval` Action Plan (`201`).
  - Action Plan priority override rejected without reason (`400`) and accepted with reason (`200`, `priorityOverridden: true`).
  - Research Centre local-only entry saved (`201`).
  - Multi-turn chat preserves session history across follow-ups and neutralizes prompt-injection attempts (`msgs=4`, `inj=1`).
  - Project Memory blocks credentials (`400`), saves clean verified note (`201`), archives (`200`).
  - Quality Control blocks guaranteed `#1` ranking claims, Decision `#54` conflicts, and secret-bearing drafts (`overallVerdict: 'block'`).
  - Recommendation queueing blocks non-compliant drafts (`400`) and queues valid drafts strictly as `pending` (`201`).
  - Public isolation: `/api/cms/public` leaks zero strategies/memory/research/chats; `/`, `/services/`, `/blog/`, `/contact/`, `/sitemap.xml`, and `/rss.xml` return `200`.
  - Regression: `/api/admin/advisor/bi`, `/conversion`, `/strategy`, `/api/admin/care/overview`, and `/api/admin/support/overview` all return `200`.
- **Environment Note:** Playwright browser binary is unavailable (`NO_BROWSER_BIN`) in this runtime, so verification covered compilation, static typing, and live HTTP/API/security/regression suites.

---

## 7. Remaining Limitations & Next Step

- Live Gemini calls require an active runtime key and external reachability; deterministic local fallback keeps core workflows usable offline or without provider quota.
- Token and billing cost figures remain `null` until returned directly by the upstream provider API.
- GitHub `main` export/push and hosting deployment remain out of scope for this local task.
- **Next valid registered Task ID:** `WPCP-P2.58-V01`.

---

## 8. Additional Integrated Requirement — Unified AI Feature Activation, Visibility, Execution & Reporting Centre

Integrated directly inside **`WPCP-P2.57-V01`** (no new Task ID and no `Decision #76` created). Opening `/69admin → AI Advisor` now lands directly on the unified **AI Control Centre** alongside the **AI Reports Centre** and **Execution History** sections.

### 8.1 Files Created & Updated for Control Centre

- **Created `/server/advisor/advisorControlCentre.ts`** — Discovers all **19 real AI-powered features** across existing backend services, builds the duplicate-free **Unified AI Reports Centre** strictly from live module snapshots, builds the **Unified Execution History** strictly from recorded logs (`callLogs`, `advisor.executionHistory`, `advisor.activityLog`, `care.activityLog`, `support.activityLog`), and provides formula-safe UTF-8 BOM CSV and Markdown serializers.
- **Created `/src/components/admin/AdminAdvisorControlCentreSections.tsx`** — Implements `AiControlCentreView` (9 KPIs, search/module/status/type filters, feature cards with `Open feature`, `Run analysis`, `Latest report`, `History`, `Enabled/Disabled` toggles where supported, and exact status/config banners), `AiReportsCentreView` (search/module/priority/sort, detail pane, CSV & Markdown export, `Open source module`), and `AiExecutionHistoryView` (feature/status filters and real execution audit table).
- **Updated `/src/types/advisorPlatform.ts`** — Added `AiFeatureActivationStatus`, `AiFeatureExecutionStatus`, `AiFeatureCategory`, `AiFeatureOpenTarget`, `AiFeatureRegistryEntry`, `UnifiedAiReportEntry`, `UnifiedExecutionHistoryEntry`, `AiControlCentreSummary`, `AiControlCentreSnapshot`, and `controlCentre` on `AdvisorPlatformSnapshot`.
- **Updated `/server/advisor/advisorPlatformEngine.ts`** — Added backward-compatible `featureToggles` persistence, in-flight `processingFeatureIds`, `setFeatureProcessing`, `getAdvisorControlCentreSnapshot`, and `setAdvisorFeatureEnabled` (rejects unknown IDs with `404` and non-toggleable or `config_required` features with `400`).
- **Updated `/server.ts`** — Mounted 4 new bearer-protected (`no-store`) endpoints reusing existing engines directly:
  1. `GET /api/admin/advisor/platform/control-centre`
  2. `PATCH /api/admin/advisor/platform/features/:id`
  3. `POST /api/admin/advisor/platform/features/:id/run` *(rate-limited; blocks `config_required`, `available_disabled`, and interactive-only features with `400`)*
  4. `GET /api/admin/advisor/platform/reports/:id/export?format=csv|md` *(raw UTF-8 BOM formula-safe CSV or Markdown attachment)*
- **Updated `/src/lib/advisorPlatformService.ts`** — Added `togglePlatformFeatureApi`, `runPlatformFeatureApi`, and `exportPlatformReportApi`.
- **Updated `/src/components/admin/AdminAdvisorPlatformTab.tsx`**, **`/src/components/admin/AdminAiAdvisorPanel.tsx`**, and **`/src/components/admin/AdminDashboard.tsx`** — Added `'control' | 'reports' | 'history'` as the default landing sections inside `AI Advisor` and wired all toggle, run, export, and cross-tab navigation callbacks.

### 8.2 Complete 19-Feature Registry (Verified Runtime State)

At verification time (`GEMINI_API_KEY` configured = `true`): **19 real AI features discovered — 17 `active` and 2 `config_required`**.

| Feature ID | Name | Module | Endpoint | Run from Hub | Status |
|---|---|---|---|---|---|
| `ai-daily-audit` | Daily AI SEO & Demand Audit | SEO Intelligence | `POST /api/admin/advisor/run` | Yes | `active` |
| `ai-proposal-generator` | Work Proposal Generator & Approval Queue | Approvals & Execution | `POST /api/admin/advisor/proposals/generate` | Yes | `active` |
| `ai-competitor-scan` | Live Competitor Gap Scanner | Research & Competitor Analysis | `POST /api/admin/advisor/competitors/scan` | Yes | `active` |
| `ai-uk-research` | UK & Surrey Keyword Research | Research & Competitor Analysis | `POST /api/admin/advisor/uk-research` | Yes | `active` |
| `ai-page-matrix` | 31-Page SEO & Metadata Matrix | SEO Intelligence | `GET /api/admin/advisor/status` | Yes | `active` |
| `ai-blog-plan` | Blog Plan & Editorial Briefs | Content Strategy | `POST /api/admin/advisor/briefs` | No (open tab) | `active` |
| `ai-content-strategy` | Content Strategy & Keyword Overlap Engine | Content Strategy | `POST /api/admin/advisor/strategy/refresh` | Yes | `active` |
| `ai-conversion-intelligence` | Conversion Optimisation & Friction Audit | Conversion Optimisation | `GET /api/admin/advisor/conversion` | Yes | `active` |
| `ai-lead-intelligence` | Lead Pipeline Intelligence | Lead Intelligence | `GET /api/admin/advisor/conversion` | No (open tab) | `active` |
| `ai-business-intelligence` | Unified Business Intelligence & Reports | Business Intelligence | `GET /api/admin/advisor/bi` | Yes | `active` |
| `ai-gsc-performance` | Google Search Console Performance Sync | SEO Intelligence | `POST /api/admin/advisor/gsc/sync` | No | **`config_required`** — requires `GSC_SITE_URL` + Google Search Console credentials |
| `ai-automation-engine` | Smart Automation Scheduler & Safety Lock | Smart Automation | `POST /api/admin/advisor/automation/run-cycle` | Yes | `active` |
| `ai-ask-advisor` | Ask Advisor (Classic Q&A) | SEO Intelligence | `POST /api/admin/advisor/ask` | No (interactive) | `active` |
| `ai-care-intelligence` | WordPress Care & Maintenance Intelligence | WordPress Care & Maintenance | `GET /api/admin/care/overview` | Yes | `active` |
| `ai-support-intelligence` | Support Desk Intelligence | Support Desk Intelligence | `GET /api/admin/support/overview` | Yes | `active` |
| `ai-cross-module` | Cross-Module Reasoning & Predictive Insights | Business Growth & Strategy | `POST /api/admin/advisor/platform/context/refresh` | Yes | `active` |
| `ai-business-strategist` | AI Business Strategist & Action Planner | Business Growth & Strategy | `POST /api/admin/advisor/platform/strategies/generate` | Yes | `active` |
| `ai-platform-chat` | Multi-Turn AI Specialist Chat & Quality Gate | Technical Analysis | `POST /api/admin/advisor/platform/chat` | No (interactive) | `active` |
| `ai-carebot` | CareBot Public Site Assistant Config | Technical Analysis | `PUT /api/admin/carebot-config` | No (open tab) | **`config_required`** — open `/69admin → CareBot` to save initial config |

### 8.3 Unified Reports Centre, History & Export Safety

- **Unified Reports Centre:** Synthesizes **13 live report entries** strictly from real snapshots/records (`rep-audit-*`, `rep-blog-plan`, `rep-comp-*`, `rep-uk-*`, `rep-content-strategy`, `rep-internal-links`, `rep-conversion-audit`, `rep-lead-intelligence`, `rep-bi-executive`, `rep-care-health`, `rep-support-intel`, `rep-cross-module`, `rep-strat-*`, `rep-res-*`, `rep-automation-health` — populated only when real data exists).
- **Exports:** CSV exports include a raw UTF-8 BOM (`0xEF 0xBB 0xBF`) and neutralize spreadsheet formulas (`=`, `+`, `-`, `@`, `\t`, `\r`); Markdown exports download cleanly as attachments.
- **Privacy & Safety:** Raw client emails, passwords, API keys, bearer tokens, and internal-only support notes are stripped from all registry summaries, reports, exports, and execution history records. Zero fabricated executions, zero automatic emails/WhatsApp, and all AI proposals stay `pending` for human approval.

### 8.4 Control Centre Live Verification (`23/23` Passed)

- **Build & Type Check:** `compile_applet` (succeeded), `lint_applet` (`tsc --noEmit`, exit `0`), and `restart_dev_server` (succeeded).
- **Live Verification (`http://127.0.0.1:3000`, `.cache/` backed up & restored cleanly):**
  - `4× HTTP 401` unauthenticated and `4× HTTP 401` invalid bearer token on the 4 new endpoints.
  - Confirmed `19` discovered features (`active=17`, `config_required=2`: `ai-gsc-performance` & `ai-carebot`), `13` live report entries, and `14` real execution history entries after a test strategy run.
  - Toggle guardrails: GSC toggle rejected (`400`), unknown ID (`404`), disable → run blocked (`400`) → re-enable works cleanly.
  - Real executions: `ai-content-strategy`, `ai-cross-module`, and `ai-business-strategist` execute through existing backend engines; `ai-gsc-performance` run rejected (`400`).
  - Raw-byte CSV export check confirmed `HTTP 200`, `hasBom=true` (`0xEF 0xBB 0xBF`), `1713` bytes, and `Content-Disposition: attachment`; Markdown export returns attachment.
  - Zero secrets or raw emails leaked; `/api/cms/public` isolated; all 6 public routes and all 6 regression routes return `200`.
- **Known Limitations:** `NO_BROWSER_BIN` prevents Playwright in this container; GSC and CareBot remain `config_required` until credentials/config are supplied; upstream token/cost metrics remain `null`.

