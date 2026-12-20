# WPCP-P2.52-V01 — AI SEO Intelligence, Content Strategy & Research Optimisation

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** 2 — Design & Development  
**Task ID:** `WPCP-P2.52-V01`  
**Status:** COMPLETED LOCALLY (`PRESERVED P2.49/P2.50/P2.51 PASSWORD-ONLY EXPRESS BACKEND & LOCAL STORE; ZERO FIREBASE RESTORATION; NO DECISION #76 CREATED; VER-17 ON HOLD; STAGE 3 NOT READY / NOT AUTHORISED`)  
**Next Valid Task ID:** `WPCP-P2.53-V01`

---

## 1. Architecture Preservation

Strictly preserved the `WPCP-P2.49-V01`, `WPCP-P2.50-V01`, and `WPCP-P2.51-V01` architecture:

- Password-only Express backend authentication (`/server/auth/adminPasswordAuth.ts`).
- Local JSON workspace persistence (`/server/admin/workspaceStore.ts`) and advisor store (`/server/.cache/ai-advisor-store.json`, `0o600`).
- Bearer-protected `/api/admin/*` endpoints guarded by `requireAdminPasswordSession`.
- Existing AI Advisor, recommendation approval workflow, SEO execution/verification engine, safe rollback with conflict protection, and optional server-side Google Search Console module.
- **Zero restoration** of Firebase Authentication, Google login, or Firestore.
- **Zero** DNS, email, hosting, `/firestore.rules`, or production deployment changes.

---

## 2. Implemented Capabilities

### A. Website Content Intelligence (`/server/advisor/contentStrategyEngine.ts`)
- Analyses all **31 canonical public routes** (`14` core protected routes + `5` supporting service routes + `12` built-in `/content/blog/*.md` guides) plus any CMS `seoPages`, `blogPosts`, `faqs`, and `services`.
- Reads actual local HTML (`dist/*/index.html`) and Markdown (`/content/blog/*.md`) to build a real **inbound/outbound internal link graph**, extract headings, word counts, metadata, primary/secondary terminology, and search intent classification (`Commercial`, `Transactional`, `Informational`, `Navigational`, `Local Commercial`).
- Detects overlapping content and conflicting targeting via token Jaccard similarity (stopwords removed) and surfaces shared terms with concrete differentiation recommendations.

### B. Advanced Content Gap Analysis
- Compares WPCarePoint’s actual route corpus against `liveCompetitorScan` and `ukLocalResearch`, prioritising opportunities by relevance score and business value (`High`, `Medium`, `Low`).
- Strictly separates **Actual Evidence (`competitorEvidence` + scan timestamp/source)** from **AI / Heuristic Interpretation (`aiInterpretation`)**.
- Preserves historical strategy gap snapshots (`contentGapHistory`, capped at 12).

### C. Intelligent Keyword-to-Page Mapping
- Maps primary & secondary keywords, intent, region (`Surrey`, `London & South East`, `England`, `UK`), target route, coverage status (`mapped`, `weak`, `missing_page`, `cannibalised`), conflicting routes, and internal link sources.
- **Zero fabricated search volumes, ranking positions, or traffic figures.**

### D. AI Content Improvement Engine
- Generates actionable recommendations per route (SEO title, meta description, heading/structure improvements, FAQ ideas, internal links, semantic terms, freshness status) with clear flags for published/protected pages and whether an active or completed proposal already exists.
- Editable directly inside `/69admin` and routed into the **existing approval & execution workflow** (`POST /api/admin/advisor/strategy/improvements/queue`) — never auto-overwriting published content.

### E. Editable Content Brief Generator
- Full persisted CRUD + queue workflow for **Blog Guide** and **Service Page** briefs (`contentBriefs`, capped at 50):
  - `POST /api/admin/advisor/briefs`
  - `PATCH /api/admin/advisor/briefs/:id`
  - `DELETE /api/admin/advisor/briefs/:id`
  - `POST /api/admin/advisor/briefs/:id/queue`
- Supports creating briefs manually or directly from any Content Gap opportunity, editing headings/questions/meta/notes inline, inline-confirmed deletion (zero `window.confirm`), and sending to the human approval queue as a `pending` proposal (zero auto-publishing).

### F. Content Quality Intelligence (Internal Heuristic)
- Evaluates every canonical page across 8 transparent dimensions: `searchIntentAlignment`, `topicalCompleteness`, `contentClarity`, `headingStructure`, `internalLinking`, `duplicateRisk`, `metadataCompleteness`, and `readability` (Flesch Reading Ease).
- Explains *why* each score/flag was generated and explicitly labels assessments as **internal heuristic checks, not actual Google ranking factors**.

### G. Research Efficiency & Freshness Tracking
- Added 10-minute reuse/deduplication (`force?: boolean`) to `runUkKeywordLocalResearch()` matching `(regionFocus, seedTopic)` alongside the existing competitor scan 10-minute dedupe and `active*Promise` overlap locks.
- Surfaces live `researchFreshness` status across Full-Site SEO Audit, UK Competitor Scan, UK & Surrey Keyword Research, Google Search Console, and Content Strategy Snapshot (timestamps, age in hours, stale indicator, source, history count, reuse note).

### H. Content Strategy Tab in `/69admin` (`/src/components/admin/AdminContentStrategyTab.tsx`)
- Mounted inside `AdminAiAdvisorPanel.tsx` as the **Content Strategy** sub-tab (`'strategy'`), featuring KPI summary strip, research freshness bar, and 6 views:
  1. `Pages & Improvements`
  2. `Content Gaps`
  3. `Keyword Map`
  4. `Internal Links`
  5. `Content Briefs`
  6. `Approved & Completed`

---

## 3. Files Created / Modified

**Created:**
- `/server/advisor/contentStrategyEngine.ts`
- `/src/components/admin/AdminContentStrategyTab.tsx`
- `/TASK_2_52_AI_SEO_INTELLIGENCE_CONTENT_STRATEGY_AND_RESEARCH_OPTIMISATION.md`

**Modified:**
- `/src/types/aiAdvisor.ts`
- `/server/advisor/aiAdvisorEngine.ts`
- `/server.ts`
- `/src/lib/adminService.ts`
- `/src/components/admin/AdminAiAdvisorPanel.tsx`
- `/src/components/admin/AdminDashboard.tsx`
- `/PROJECT_STATUS.md`
- `/PROMPT_REGISTER.md`

---

## 4. Verification Summary

- **`compile_applet`:** PASS
- **`lint_applet` (`tsc --noEmit`):** PASS (`0` errors)
- **Live Express API Verification (`http://127.0.0.1:3000`):**
  - All 7 new endpoints returned `HTTP 401` when unauthenticated (`GET /strategy`, `POST /strategy/refresh`, `POST /strategy/improvements/queue`, `POST /briefs`, `PATCH /briefs/:id`, `POST /briefs/:id/queue`, `DELETE /briefs/:id`).
  - Password login succeeded and `GET /api/admin/advisor/strategy` returned all **31 canonical public routes** (`14` core + `5` supporting services + `12` built-in Markdown guides), overlap checks, evidence-vs-interpretation gap entries, keyword-to-page mappings, internal link suggestions, research freshness metadata, and the non-Google-ranking heuristic disclaimer.
  - `POST /api/admin/advisor/strategy/refresh` persisted a gap history snapshot.
  - Brief workflow (`create -> patch -> send to approval queue -> delete`) passed with queued proposal strictly in `pending` status (not auto-published).
  - Improvement queueing passed with proposal strictly in `pending` status (published content untouched).
  - Public routes (`/`, `/services/`, `/blog/`, `/sitemap.xml`, `/rss.xml`) all returned `HTTP 200`.
  - Pre-test `/server/.cache/ai-advisor-store.json` and `/server/.cache/admin-workspace.json` snapshots restored and dev server restarted cleanly.
- **Playwright:** Local Chromium binary unavailable in container (`NO_BROWSER_BIN`); verified via TypeScript compilation, Vite bundle, and live HTTP/API tests.

---

## 5. Governance Boundaries

- Preserved Tasks `1.1–2.51` and Decisions `#1–#75` verbatim.
- **No `Decision #76` created.**
- `VER-17` remains strictly `ON HOLD`; `VER-04`–`VER-06` and `VER-18` remain `BLOCKED`.
- Stage 3 remains `NOT READY / NOT AUTHORISED`.
- Next valid task ID: **`WPCP-P2.53-V01`**.
