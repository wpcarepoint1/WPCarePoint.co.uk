# WPCP-P2.39-V01 — Admin Dashboard Upgrade & `/69admin` Routing

**Prompt ID:** `WPCP-P2.39-V01`  
**Project:** `WPCarePoint.co.uk` Rebuild & Controlled Reopening  
**Stage:** Stage 2 — Design & Development / Release 1 (`LOCAL IMPLEMENTATION & QA VERIFICATION`)  
**Previous Completed Task:** `WPCP-P2.38-V01` (`Task 2.38`: UK SEO Growth Implementation - Phase 1)  
**Date:** `2026-12-09`  
**Governance Status:** Tasks `1.1–2.38` and Decisions `#1–#75` preserved **verbatim**. **No `Decision #76` created.**  
**Firebase Console (`Task 2.33`) Dependency:** Deferred externally — `/firestore.rules`, `/firebase-applet-config.json`, hosting, DNS, and production remain **untouched and undeployed**.  
**Deployment Status:** **NOT DEPLOYED.**

---

## 1. Executive Summary & Governance Verification

`WPCP-P2.39-V01` upgrades the WPCarePoint administration interface into a responsive, keyboard-accessible operations workspace and wires the dedicated `/69admin` route (`/69admin` and `/69admin/`) without touching Firebase rules, hosting configs, DNS, or production deployments.

### Governance Checks Before & After Implementation
- Verified `/PROJECT_STATUS.md` and `/PROMPT_REGISTER.md`: confirmed `WPCP-P2.38-V01` was the latest completed task and `WPCP-P2.39-V01` is the authorised next sequential ID.
- Preserved Tasks `1.1–2.38` and Decisions `#1–#75` verbatim; **zero `Decision #76` created**.
- Kept `/firestore.rules` (passed `npx eslint firestore.rules` cleanly), `/firebase-applet-config.json`, public `sitemap.xml` (`20` routes), `robots.txt`, `rss.xml`, `llms.txt`, and `llms-full.txt` untouched and clean of `/69admin`.
- Kept `/admin` and `/admin/` returning `HTTP 404` with `X-Robots-Tag: noindex, nofollow`.

---

## 2. Architecture & File Changes

| File | Scope of Change | Purpose |
| :--- | :--- | :--- |
| `/src/lib/adminAuthUtils.ts` | Added `isAdminPath(pathname)` and updated `scrubAuthActionParamsFromUrl(keepAdminContext = true)` | Detects `/69admin` / `/69admin/` paths cleanly and scrubs `oobCode`/`apiKey`/`mode` parameters without dropping `/69admin/` or forcing `#admin` |
| `/src/utils/routeSeo.ts` | Added `applyAdminSeo()` | Enforces `noindex, nofollow` robots directive, removes `<link rel="canonical">`, `hreflang`, and `og:url`, and sets restricted admin JSON-LD metadata on SPA transitions into `/69admin/` |
| `/src/routeLoader.ts` | Added `{ kind: 'admin'; path: '/69admin/' }` to `ResolvedRouteBundle` | Resolves `/69admin` & `/69admin/` without importing `HomePageView` or public landing bundles |
| `/src/App.tsx` | Integrated `isDedicatedAdminRoute` (`routeState.kind === 'admin'`), `applyAdminSeo()`, `popstate`/`hashchange` sync, and clean exit via `closeAdmin()` | Serves dedicated full-viewport workspace on `/69admin/` (hiding public `SiteHeader`, `SiteFooter`, and `CareBotWidget`), keeps backward-compatible `#admin` and `?mode=resetPassword&oobCode=...` flows intact, and restores `/` SEO when closing back to the public website |
| `/vite.config.ts` | Added `buildAdminPrerenderHtml()` and wrote `dist/69admin/index.html` inside `closeBundle` | Generates dedicated restricted static entry at `dist/69admin/index.html` (`noindex, nofollow`, zero canonical/hreflang/og:url, excluded from `sitemap.xml` and `rss.xml`) |
| `/server.ts` | Added `ADMIN_ROUTE_PATH = '/69admin/'`, `isAdminEntryRoute()`, dev/prod response headers, and `redirect: false` on `express.static` | Serves both `/69admin` and `/69admin/` with HTTP `200`, `X-Robots-Tag: noindex, nofollow`, and `Cache-Control: no-store` while keeping `/admin` and `/admin/` returning `HTTP 404` |
| `/src/components/admin/AdminDashboard.tsx` | Upgraded Gate 0/1/2/2B/3 shell, collapsible sidebar (`w-64` <-> `w-[72px]`), mobile drawer (`Escape` close), sticky top bar with breadcrumb & manual refresh, `toastTimerRef` cleanup, verified-email guard before `refreshWorkspace()`, `#carebot-admin` navigation handoff, `/69admin/` reset `continueUrl`, and wired `AdminGuidesTab` + `AdminAccountSystemTab` | Delivers modern WPCarePoint workspace shell (`#00749c`, `#003b4f`, `#00b2d4`, `#f7f9fa`, `#2e2e2e`, `#57626c`) without leaking protected CRM/workspace DOM when unauthenticated |
| `/src/components/admin/AdminOverviewTab.tsx` | Upgraded with Workspace Ready strip, quick actions, 4 role-aware KPI cards, Leads pipeline bars (`new`, `qualified`, `proposal`, `won`, `archived`) + latest 4 enquiries, Markdown guide count, and audit activity timeline | Surfaces real Firestore snapshot counts and read-only Markdown guide telemetry without synthetic placeholders |
| `/src/components/admin/AdminBrandTab.tsx` | Added character counters (`tabular-nums`), `https://` / `/` URL validation + verify links, and live announcement banner preview | Prevents rule-limit overflows and broken announcement links before saving to `siteSettings/brand` |
| `/src/components/admin/AdminContentTabs.tsx` | Added instant search filtering on Services and FAQs, `Escape` modal close handling, and new read-only `AdminGuidesTab` (`BLOG_POSTS`, `/blog/`, `/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`) | Improves multi-record editorial navigation and exposes the Markdown guide inventory inside admin |
| `/src/components/admin/AdminLeadsTab.tsx` | Added sort controls (`updated`, `status`, `name`), responsive mobile lead cards, inline pipeline status selects, `Escape` close handling, and `Inspect` detail modal | Supports desktop CRM table & mobile lead triage using exact schema statuses |
| `/src/components/admin/AdminSystemTabs.tsx` | Added quick-prompt limit feedback (`AdminCareBotTab`), `/69admin/` setup copy (`AdminTeamTab`), search + section filtering (`AdminAuditTab`), and new `AdminAccountSystemTab` (session details, UID copy, password reset email request, live `testFirestoreConnection()` check) | Completes operations, RBAC governance, and diagnostics tooling without changing Firestore schema rules |
| `/scripts/verify-build-artifacts.mjs` | Added `dist/69admin/index.html`, absence of `dist/admin/index.html`, and zero-`/69admin` crawl-file assertions | Blocks accidental public indexing or sitemap/RSS/llms leakage of `/69admin` |
| `/scripts/qa-local-server.mjs` | Added `/admin` & `/admin/` `404` checks, `/69admin` & `/69admin/` HTTP header checks, and 4-viewport Playwright checks (reload, URL scrubbing, Return-to-Website SEO restore, zero unauth leak, `#admin` modal) | Verifies end-to-end routing, security boundaries, and responsive layout automatically |

---

## 3. Verification Results (Honest Status Separation)

| Check | Outcome | Scope / Notes |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | Zero errors across all updated source modules |
| Production Build (`compile_applet` / `vite build && npm run verify:build`) | **PASS** | `20` public routes + `dist/404.html` + `dist/69admin/index.html` (`noindex, nofollow`, zero canonical/sitemap exposure); `dist/admin/index.html` absent |
| Firestore Rules Lint (`npx eslint firestore.rules`) | **PASS** | Zero lint errors; `/firestore.rules` unmodified |
| Local Server & Playwright QA (`node scripts/qa-local-server.mjs`) | **PASS** | `20` public routes HTTP `200`; `8` unknown routes (incl. `/admin`, `/admin/`) HTTP `404` + `noindex`; `/69admin` & `/69admin/` HTTP `200` + `X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store`; `180` (`20 × 9`) public checks + `4`-viewport `/69admin` checks, reload persistence, `?mode=resetPassword&oobCode=...` URL scrubbing, Return-to-Website `/` SEO restoration, zero unauthenticated CRM DOM leak, and `#admin` modal check |
| Authenticated Firestore Save / Seed / RBAC Runtime Walkthrough | **BLOCKED EXTERNALLY** | Cannot execute live authenticated sign-in or Firestore mutations locally without interactive credentials / manual Firebase Console enablement (`Task 2.33` deferred externally) |

---

## 4. Governance & Next Steps

- `/69admin` is ready locally as the dedicated restricted administration entry alongside backward-compatible `#admin` links.
- No production deployment, Firebase Console change, DNS update, or `/firestore.rules` edit was performed.
- Stage 3 production launch remains **`NOT READY / NOT AUTHORISED`** pending prior release gates (`VER-04`–`VER-06`, `VER-17` on hold, `VER-18`) and Firebase Console auth readiness.
